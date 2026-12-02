// Checks the generated token CSS in a real browser (Chromium through Playwright): every token is
// applied to an element, read back as a computed value, and compared with the Figma export.
// Runs at the three Layout widths and in Light and Dark.
//
//   pnpm tokens:browser     needs Playwright (not a project dependency); set NODE_PATH if it is global
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '../..');
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright is not installed. Install it, or set NODE_PATH to a global install.');
  process.exit(1);
}

const data = JSON.parse(
  fs.readFileSync(path.join(root, 'docs/handoff/tokens/variables.json'), 'utf8'),
);
const read = (f) => fs.readFileSync(path.join(root, 'packages/ui/src/tokens', f), 'utf8');
const css = ['primitive.css', 'semantic.css', 'layout.css'].map(read).join('\n');

const col = (n) => data.collections.find((c) => c.name === n);
const prim = new Map(col('Primitive').variables.map((v) => [v.name, v]));
const cssName = (w) => w.match(/^var\((--[a-z0-9-]+)\)$/)?.[1] ?? null;

// Expected values, resolved from the export alone (independent of the CSS build).
const resolve = (x) =>
  x && typeof x === 'object' ? resolve(prim.get(x.alias).valuesByMode.Global) : x;
const hexToRgb = (h) => {
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  const a = h.length === 9 ? n(7) / 255 : 1;
  return a === 1
    ? `rgb(${n(1)}, ${n(3)}, ${n(5)})`
    : `rgba(${n(1)}, ${n(3)}, ${n(5)}, ${Math.round(a * 1000) / 1000})`;
};

const checks = []; // { kind, name, prop, expected, mode?, width? }
const PX_GROUPS =
  /^(Typography\/(Font size|Line height|Letter spacing)|Spacing\/space-unit|Border radius|Border width|Breakpoint|Container)\//;
for (const v of col('Primitive').variables) {
  const name = cssName(v.codeSyntax.WEB);
  if (!name) continue;
  const x = v.valuesByMode.Global;
  if (v.type === 'COLOR') checks.push({ kind: 'colour', name, expected: hexToRgb(x) });
  else if (PX_GROUPS.test(v.name)) checks.push({ kind: 'length', name, expected: x });
  else if (/^Blur\//.test(v.name)) checks.push({ kind: 'length', name, expected: x / 2 });
  else if (/^(Duration|Delay)\//.test(v.name))
    checks.push({ kind: 'time', name, expected: x / 1000 });
  else if (/^Easing\//.test(v.name)) checks.push({ kind: 'easing', name, expected: x });
}
const semMode = (mode) =>
  col('Semantic').variables.map((v) => ({
    kind: 'colour',
    name: cssName(v.codeSyntax.WEB),
    expected: hexToRgb(resolve(v.valuesByMode[mode])),
    mode,
  }));
const layoutAt = (mode) =>
  col('Layout').variables.map((v) => {
    const x = resolve(v.valuesByMode[mode]);
    return {
      kind: v.name === 'columns' ? 'number' : 'length',
      name: cssName(v.codeSyntax.WEB),
      expected: x,
      layout: mode,
    };
  });

const browser = await chromium.launch();
let failures = 0;
let total = 0;
const report = (label, results) => {
  const bad = results.filter((r) => !r.ok);
  total += results.length;
  failures += bad.length;
  console.log(
    `${bad.length ? '✖' : '✔'} ${label}: ${results.length - bad.length}/${results.length}`,
  );
  for (const r of bad.slice(0, 8))
    console.log(`    ${r.name}: expected ${r.expected}, got ${r.got}`);
};

for (const [mode, theme] of [
  ['Light', 'light'],
  ['Dark', 'dark'],
]) {
  for (const [layout, width] of [
    ['base', 390],
    ['md', 768],
    ['lg', 1024],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    await page.setContent(
      `<!doctype html><html data-theme="${theme}"><head><style>${css}</style></head><body></body></html>`,
    );
    const list = [
      ...(mode === 'Light' && layout === 'base' ? checks : []),
      ...semMode(mode),
      ...layoutAt(layout),
    ].filter((c) => !c.layout || c.layout === layout);
    const results = await page.evaluate((list) => {
      const el = document.createElement('div');
      el.style.cssText = 'position:absolute;left:0;top:0;';
      document.body.appendChild(el);
      return list.map((c) => {
        el.removeAttribute('style');
        el.style.cssText = 'position:absolute;left:0;top:0;';
        let got;
        if (c.kind === 'colour') {
          el.style.color = `var(${c.name})`;
          got = getComputedStyle(el).color;
        } else if (c.kind === 'length') {
          el.style.marginLeft = `var(${c.name})`;
          got = parseFloat(getComputedStyle(el).marginLeft);
        } else if (c.kind === 'time') {
          el.style.transitionDuration = `var(${c.name})`;
          got = parseFloat(getComputedStyle(el).transitionDuration);
        } else if (c.kind === 'easing') {
          el.style.transitionTimingFunction = `var(${c.name})`;
          got = getComputedStyle(el).transitionTimingFunction;
        } else if (c.kind === 'number') {
          got = Number(getComputedStyle(document.documentElement).getPropertyValue(c.name));
        }
        // Colours: compare the channels, with a little room on alpha (the browser reports it
        // to two decimals, so 0x29 = 0.1608 comes back as 0.16).
        const channels = (s) => {
          const n = (s.match(/[\d.]+/g) ?? []).map(Number);
          return n.length === 3 ? [...n, 1] : n;
        };
        const sameColour = (a, b) =>
          a.length === 4 &&
          b.length === 4 &&
          a.every((n, i) => Math.abs(n - b[i]) < (i === 3 ? 0.006 : 0.5));
        const ok =
          c.kind === 'colour'
            ? sameColour(channels(got), channels(c.expected))
            : typeof c.expected === 'number'
              ? Math.abs(got - c.expected) < 0.01
              : got === c.expected;
        return { name: c.name, expected: c.expected, got, ok };
      });
    }, list);
    report(`${mode}, ${width}px (${layout})`, results);
    await page.close();
  }
}
await browser.close();
console.log(failures ? `\n${failures} of ${total} checks failed` : `\nAll ${total} checks passed`);
process.exit(failures ? 1 : 0);
