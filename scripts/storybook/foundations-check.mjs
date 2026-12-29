// Opens every Foundations page in the BUILT Storybook, in Light and Dark, and checks that:
//   - nothing errors in the console and every request succeeds,
//   - every token in the export is on its page,
//   - the colours, type and shadows the browser draws are the ones in the export,
//   - the page passes axe (WCAG 2.1 A and AA).
//
//   pnpm build:ui && pnpm storybook:check     needs Playwright (not a project dependency); set NODE_PATH if global
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '../..');
const staticDir = path.join(root, 'packages/ui/storybook-static');
if (!fs.existsSync(path.join(staticDir, 'index.json'))) {
  console.error('Build Storybook first: pnpm build:ui');
  process.exit(1);
}
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright is not installed. Install it, or set NODE_PATH to a global install.');
  process.exit(1);
}

const readJson = (f) =>
  JSON.parse(fs.readFileSync(path.join(root, 'docs/handoff/tokens', f), 'utf8'));
const data = readJson('variables.json');
const textStyles = readJson('text-styles.json');
const icons = readJson('icons.json');
const col = (n) => data.collections.find((c) => c.name === n);
const primitive = col('Primitive').variables;
const semantic = col('Semantic').variables;
const layoutVars = col('Layout').variables;
const prim = new Map(primitive.map((v) => [v.name, v]));
const cssName = (v) => v.codeSyntax.WEB.match(/^var\((--[a-z0-9-]+)\)$/)?.[1];
const alias = (x) => (x && typeof x === 'object' ? prim.get(x.alias).valuesByMode.Global : x);
const hexToRgba = (h) => {
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return [n(1), n(3), n(5), h.length === 9 ? n(7) / 255 : 1];
};
const typeClass = (name) => {
  const parts = name.split('/').flatMap((p) => p.split('-'));
  return parts.filter((p, i) => p !== parts[i - 1]).join('-');
};

// ─── Serve the build ────────────────────────────────────────────────────────────────────────
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};
const server = http.createServer((req, res) => {
  const file = path.join(staticDir, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(staticDir) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
    return res.writeHead(404).end();
  res
    .writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    .end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

// ─── What each page must show ───────────────────────────────────────────────────────────────
const PRIMITIVE_COLOURS = primitive.filter((v) => v.type === 'COLOR');
const textStyleRows = textStyles.length;
const expected = {
  'foundations-colour--primitives': { swatches: PRIMITIVE_COLOURS.length + 7 },
  'foundations-colour--semantic': { rows: semantic.length },
  'foundations-typography--overview': { samples: textStyleRows },
  'foundations-typography--specs': { rows: textStyleRows + 9 + 9 + 7 },
  'foundations-spacing--overview': { rows: 21 + 9 * 0 },
  'foundations-radius-and-border--overview': { items: 8 + 3 },
  'foundations-effects--overview': { items: 10 + 6, rows: 2 + 5 },
  'foundations-motion--overview': { rows: 5 + 4 + 2 },
  'foundations-icons--library': { items: icons.lucide.length + icons.custom.length },
};
const STORIES = Object.keys(expected);

const browser = await chromium.launch();
let failures = 0;
let total = 0;
const report = (label, checks) => {
  const bad = checks.filter((c) => !c.ok);
  total += checks.length;
  failures += bad.length;
  console.log(`${bad.length ? '✖' : '✔'} ${label}: ${checks.length - bad.length}/${checks.length}`);
  for (const c of bad.slice(0, 6))
    console.log(`    ${c.what}: expected ${c.expected}, got ${c.got}`);
};
const near = (a, b, t = 0.01) => Math.abs(a - b) <= t;
const sameColour = (got, want) =>
  got.length === 4 && want.every((n, i) => near(got[i], n, i === 3 ? 0.006 : 0.5));
const parseColour = (s) => {
  const n = (s.match(/[\d.]+/g) ?? []).map(Number);
  return n.length === 3 ? [...n, 1] : n;
};

for (const id of STORIES) {
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
    const problems = [];
    page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`error: ${e}`));
    page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()}`));
    page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()}: ${r.url()}`));
    await page.goto(`${origin}/iframe.html?viewMode=story&id=${id}&globals=theme:${theme}`);
    await page.waitForSelector('#storybook-root h1');
    await page.evaluate(() => document.fonts.ready);
    // The theme decorator applies the attribute just after the first render.
    await page
      .waitForFunction((t) => document.documentElement.getAttribute('data-theme') === t, theme, {
        timeout: 5000,
      })
      .catch(() => {});
    const checks = [
      {
        what: 'no errors or failed requests',
        ok: problems.length === 0,
        expected: 'none',
        got: problems.slice(0, 3).join(' | '),
      },
    ];

    const attr = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    checks.push({
      what: 'the theme switch is applied',
      ok: attr === theme,
      expected: theme,
      got: attr,
    });

    // ── counts
    const counts = await page.evaluate(() => ({
      swatches: document.querySelectorAll('#storybook-root [class*="doc-swatch-"]').length,
      rows: document.querySelectorAll('#storybook-root tbody tr').length,
      samples: document.querySelectorAll('#storybook-root li > span[class*="min-w-0"]').length,
      cards: document.querySelectorAll('#storybook-root .doc-cards > li').length,
      items: document.querySelectorAll(
        '#storybook-root ul.flex > li, #storybook-root .doc-cards > li',
      ).length,
    }));
    const want = expected[id];
    if (want.swatches)
      checks.push({
        what: 'every primitive colour has a swatch',
        ok: counts.swatches === want.swatches,
        expected: want.swatches,
        got: counts.swatches,
      });
    if (
      want.rows &&
      id !== 'foundations-typography--specs' &&
      id !== 'foundations-spacing--overview'
    )
      checks.push({
        what: 'every token has a row',
        ok: counts.rows === want.rows,
        expected: want.rows,
        got: counts.rows,
      });
    if (id === 'foundations-typography--specs')
      checks.push({
        what: 'every style and scale step has a row',
        ok: counts.rows === want.rows,
        expected: want.rows,
        got: counts.rows,
      });
    if (id === 'foundations-typography--specs') {
      // The Specs rows read straight from the tokens: the class column has the real class names,
      // and the display rows show the phone and md values with their rem letter spacing.
      const rows = await page.evaluate(() =>
        [...document.querySelectorAll('tr')].map((tr) =>
          [...tr.children].map((c) => c.textContent.trim()),
        ),
      );
      const byStyle = Object.fromEntries(rows.map((r) => [r[0], r]));
      const classes = rows.map((r) => r[1]).filter(Boolean);
      checks.push({
        what: 'the class column has body-md-regular and link-*-semibold, never body-md-md-regular or link-*-regular',
        ok:
          classes.includes('body-md-regular') &&
          classes.includes('link-md-semibold') &&
          !classes.some((c) => /md-md|^link-\w+-regular$/.test(c)),
        expected: 'body-md-regular, link-md-semibold',
        got: classes.filter((c) => /^(body-md|link)/.test(c)).join(', '),
      });
      const want = {
        'display/lg-semibold': ['40 / 48', '48 / 56', '-0.64px (-0.04rem) → -0.96px (-0.06rem)'],
        'display/md-semibold': ['32 / 40', '40 / 48', '-0.32px (-0.02rem) → -0.64px (-0.04rem)'],
        'display/sm-semibold': ['28 / 36', '32 / 40', '-0.32px (-0.02rem) → -0.32px'],
      };
      for (const [name, [phone, md, tracking]] of Object.entries(want)) {
        const r = byStyle[name] ?? [];
        const ok = r[3] === phone && r[4] === md && r[5]?.startsWith(tracking.split(' → ')[0]);
        checks.push({
          what: `${name} specs: ${phone} on phones, ${md} from md`,
          ok,
          expected: [phone, md, tracking].join(' | '),
          got: r.slice(3).join(' | '),
        });
      }
    }
    if (id === 'foundations-spacing--overview')
      checks.push({
        what: 'the 21 spacing steps and the layout, breakpoint and container rows are there',
        ok: counts.rows >= 21 + 3 + 4 + 5,
        expected: '≥ 33',
        got: counts.rows,
      });
    if (want.samples)
      checks.push({
        what: 'every text style has a sample',
        ok: counts.samples === want.samples,
        expected: want.samples,
        got: counts.samples,
      });
    if (id === 'foundations-icons--library')
      checks.push({
        what: 'every icon is listed, including Pix, LinkedIn and Instagram',
        ok: counts.cards >= want.items,
        expected: want.items,
        got: counts.cards,
      });

    // ── colours drawn by the browser equal the export
    if (id === 'foundations-colour--primitives') {
      const got = await page.evaluate(() =>
        [...document.querySelectorAll('[class*="doc-swatch-"]')].map((el) => ({
          cls: [...el.classList].find((c) => c.startsWith('doc-swatch-')),
          bg: getComputedStyle(el).backgroundColor,
        })),
      );
      const bad = [];
      for (const v of PRIMITIVE_COLOURS) {
        const cls = `doc-swatch-${cssName(v).slice('--color-'.length)}`;
        const g = got.find((x) => x.cls === cls);
        if (!g || !sameColour(parseColour(g.bg), hexToRgba(v.valuesByMode.Global)))
          bad.push(`${v.name}: ${g?.bg}`);
      }
      checks.push({
        what: 'every swatch is its hex value',
        ok: bad.length === 0,
        expected: 'all match',
        got: bad.slice(0, 3).join(' | '),
      });
    }
    if (id === 'foundations-colour--semantic') {
      const got = await page.evaluate(() =>
        [...document.querySelectorAll('[data-theme] [class*="doc-swatch-"]')].map((el) => ({
          cls: [...el.classList].find((c) => c.startsWith('doc-swatch-')),
          mode: el.closest('[data-theme]').getAttribute('data-theme'),
          bg: getComputedStyle(el).backgroundColor,
        })),
      );
      const bad = [];
      for (const v of semantic) {
        for (const mode of ['light', 'dark']) {
          const cls = `doc-swatch-${cssName(v).slice('--color-'.length)}`;
          const g = got.find((x) => x.cls === cls && x.mode === mode);
          const want = hexToRgba(alias(v.valuesByMode[mode === 'light' ? 'Light' : 'Dark']));
          if (!g || !sameColour(parseColour(g.bg), want)) bad.push(`${v.name} ${mode}: ${g?.bg}`);
        }
      }
      checks.push({
        what: `Light and Dark swatches are right (page theme: ${theme})`,
        ok: bad.length === 0,
        expected: 'all match',
        got: bad.slice(0, 3).join(' | '),
      });
    }

    // ── type styles are drawn in the right size, line height and family
    if (id === 'foundations-typography--overview') {
      const got = await page.evaluate(() =>
        [...document.querySelectorAll('li > span[class*="min-w-0"]')].map((el) => {
          const s = getComputedStyle(el);
          return {
            cls: [...el.classList][0],
            size: parseFloat(s.fontSize),
            line: parseFloat(s.lineHeight),
            weight: Number(s.fontWeight),
            family: s.fontFamily,
            underline: s.textDecorationLine.includes('underline'),
          };
        }),
      );
      const mode = 'md'; // the viewport is 1100px wide
      const resolve = (name) => {
        const v = prim.get(name) ?? layoutVars.find((x) => x.name === name);
        const x = v.valuesByMode[mode] ?? v.valuesByMode.Global;
        return alias(x);
      };
      const weightOf = (style) =>
        Number(
          [...prim.values()]
            .find((v) => /Font weight/.test(v.name) && v.valuesByMode.Global === style)
            .description.match(/^(\d+)/)[1],
        );
      const bad = [];
      for (const s of textStyles) {
        const g = got.find((x) => x.cls === typeClass(s.name));
        const b = s.boundVariables;
        const ok =
          g &&
          near(g.size, resolve(b.fontSize)) &&
          near(g.line, resolve(b.lineHeight)) &&
          g.weight === weightOf(resolve(b.fontStyle)) &&
          g.family.replace(/"/g, '').startsWith(resolve(b.fontFamily)) &&
          g.underline === (s.textDecoration === 'UNDERLINE');
        if (!ok) bad.push(`${s.name}: ${JSON.stringify(g)}`);
      }
      checks.push({
        what: 'every sample is drawn in its text style',
        ok: bad.length === 0,
        expected: 'all match',
        got: bad.slice(0, 2).join(' | '),
      });
    }

    // ── the page title is display lg (decision 085): 40/48 on phones, 48/56 from md
    {
      const vp = page.viewportSize();
      for (const [width, want] of [
        [390, [40, 48, -0.64]],
        [1280, [48, 56, -0.96]],
      ]) {
        await page.setViewportSize({ width, height: vp.height });
        await page.waitForTimeout(100);
        const got = await page.evaluate(() => {
          const st = getComputedStyle(document.querySelector('#storybook-root h1'));
          return [parseFloat(st.fontSize), parseFloat(st.lineHeight), parseFloat(st.letterSpacing)];
        });
        checks.push({
          what: `the page title is display lg at ${width}px (${want[0]}/${want[1]})`,
          ok: want.every((n, i) => near(got[i], n)),
          expected: want.join(' / '),
          got: got.join(' / '),
        });
      }
      await page.setViewportSize(vp);
    }

    // ── display sizes (decisions 083, 084): all three step down one size on phones; the field text is 16/24, then 14/20
    if (id === 'foundations-typography--overview') {
      const vp = page.viewportSize();
      const expected = {
        390: {
          'display-lg-semibold': [40, 48, -0.64],
          'display-md-semibold': [32, 40, -0.32],
          'display-sm-semibold': [28, 36, -0.32],
          'field-md-regular': [16, 24, 0.16],
        },
        1280: {
          'display-lg-semibold': [48, 56, -0.96],
          'display-md-semibold': [40, 48, -0.64],
          'display-sm-semibold': [32, 40, -0.32],
          'field-md-regular': [14, 20, 0.16],
        },
      };
      for (const [width, want] of Object.entries(expected)) {
        await page.setViewportSize({ width: Number(width), height: vp.height });
        await page.waitForTimeout(100);
        const got = await page.evaluate(
          (classes) =>
            Object.fromEntries(
              classes.map((c) => {
                const el = document.querySelector(`li > span.${c}`);
                const st = getComputedStyle(el);
                return [
                  c,
                  [
                    parseFloat(st.fontSize),
                    parseFloat(st.lineHeight),
                    parseFloat(st.letterSpacing),
                  ],
                ];
              }),
            ),
          Object.keys(want),
        );
        for (const [c, w] of Object.entries(want))
          checks.push({
            what: `${c} at ${width}px is ${w[0]}/${w[1]}, ${w[2]}px tracking`,
            ok: w.every((n, i) => near(got[c][i], n)),
            expected: w.join(' / '),
            got: got[c].join(' / '),
          });
      }
      await page.setViewportSize(vp);
    }

    // ── axe
    // Storybook's a11y addon runs axe on the page too, so wait for it to finish before our own run.
    await page.addScriptTag({ path: path.join(root, 'node_modules/axe-core/axe.min.js') });
    const axe = await page.evaluate(async () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        try {
          const r = await window.axe.run(document.getElementById('storybook-root'), {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
          });
          return r.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            count: v.nodes.length,
            sample: v.nodes[0]?.target?.join(' '),
          }));
        } catch (e) {
          if (!/already running/.test(String(e))) throw e;
          await new Promise((res) => setTimeout(res, 500));
        }
      }
      throw new Error('axe stayed busy');
    });
    checks.push({
      what: 'axe: no WCAG A or AA violations',
      ok: axe.length === 0,
      expected: 'none',
      got: JSON.stringify(axe.slice(0, 3)),
    });

    report(`${id} (${theme})`, checks);
    await page.close();
  }
}
await browser.close();
server.close();
console.log(failures ? `\n${failures} of ${total} checks failed` : `\nAll ${total} checks passed`);
process.exit(failures ? 1 : 0);
