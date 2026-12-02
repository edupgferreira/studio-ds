// Checks the compiled stylesheet (Tailwind + the tokens + the hand-written styles) in Chromium:
// type styles at each Layout width, shadows in Light and Dark, the focus ring, the touch target,
// reduced motion, the base styles and font loading. Expected values come from the Figma export.
//
//   pnpm tokens:browser     needs Playwright (not a project dependency); set NODE_PATH if it is global
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { compile } from '@tailwindcss/node';

const root = path.resolve(import.meta.dirname, '../..');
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
const effectStyles = readJson('effect-styles.json');
const col = (n) => data.collections.find((c) => c.name === n);
const prim = new Map(col('Primitive').variables.map((v) => [v.name, v]));
const lay = new Map(col('Layout').variables.map((v) => [v.name, v]));
const sem = new Map(col('Semantic').variables.map((v) => [v.name, v]));

// ─── The page under test ────────────────────────────────────────────────────────────────────
const stylesDir = path.join(root, 'packages/ui/src/styles');
const typeClass = (name) => {
  const parts = name.split('/').flatMap((p) => p.split('-'));
  return parts.filter((p, i) => p !== parts[i - 1]).join('-');
};
const SHADOWS = ['xs', 'sm', 'md', 'lg', 'xl'];
const candidates = [
  ...textStyles.map((s) => typeClass(s.name)),
  ...SHADOWS.map((s) => `shadow-${s}`),
  'focus-ring-edge',
  'focus-ring-outside',
  'touch-target',
  'relative',
  'p-0',
  'md:p-8',
  'bg-neutral-strong',
  'text-neutral-subtle',
  'border-neutral-strong',
  'icon-highlight-default',
  'border',
  'border-2',
  'duration-slow',
  'animate-spin',
  'blur-raised',
  'rounded-md',
  'opacity-0',
  'opacity-100',
  'z-base',
  'z-sticky',
  'z-overlay',
  'z-popover',
  'z-tooltip',
];
const compiler = await compile(fs.readFileSync(path.join(stylesDir, 'index.css'), 'utf8'), {
  base: stylesDir,
  onDependency() {},
});
const compiled = compiler.build(candidates);

// Serve the font files, so the @font-face urls work.
const fontsDir = path.join(root, 'packages/ui/src/fonts');
const server = http.createServer((req, res) => {
  const file = path.join(fontsDir, decodeURIComponent(req.url.slice(1)));
  if (!file.startsWith(fontsDir) || !fs.existsSync(file)) return res.writeHead(404).end();
  res
    .writeHead(200, { 'content-type': 'font/woff2', 'access-control-allow-origin': '*' })
    .end(fs.readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const css = compiled.replace(/url\('\.\.\/fonts\//g, `url('${origin}/`);

// ─── Expected values, from the export ──────────────────────────────────────────────────────
const alias = (x) => (x && typeof x === 'object' ? prim.get(x.alias).valuesByMode.Global : x);
const modeAt = (width) => (width >= 1024 ? 'lg' : width >= 768 ? 'md' : 'base');
const weightNumber = (style) =>
  Number(
    [...prim.values()]
      .find((v) => /Font weight/.test(v.name) && v.valuesByMode.Global === style)
      .description.match(/^(\d+)/)[1],
  );
const resolveBound = (name, width) =>
  prim.has(name)
    ? alias(prim.get(name).valuesByMode.Global)
    : alias(lay.get(name).valuesByMode[modeAt(width)]);
const hexToRgba = (h) => {
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return [n(1), n(3), n(5), h.length === 9 ? n(7) / 255 : 1];
};
const semColour = (name, theme) =>
  hexToRgba(alias(sem.get(name).valuesByMode[theme === 'dark' ? 'Dark' : 'Light']));

// ─── Run ────────────────────────────────────────────────────────────────────────────────────
const browser = await chromium.launch();
let failures = 0;
let total = 0;
const check = (label, results) => {
  const bad = results.filter((r) => !r.ok);
  total += results.length;
  failures += bad.length;
  console.log(
    `${bad.length ? '✖' : '✔'} ${label}: ${results.length - bad.length}/${results.length}`,
  );
  for (const r of bad.slice(0, 6))
    console.log(`    ${r.what}: expected ${r.expected}, got ${r.got}`);
};
const near = (a, b, tolerance = 0.01) => Math.abs(a - b) <= tolerance;
// Shadow utilities start with an invisible layer ("0 0 transparent") that keeps the focus halo's slot valid.
const isPlaceholder = (l) => l.rgba[3] === 0 && !l.x && !l.y && !l.blur && !l.spread;
const sameColour = (got, want) =>
  got.length === 4 && want.every((n, i) => near(got[i], n, i === 3 ? 0.006 : 0.5));

async function openPage({ width, theme = 'light', reducedMotion = 'no-preference' }) {
  const context = await browser.newContext({ viewport: { width, height: 700 }, reducedMotion });
  const page = await context.newPage();
  await page.setContent(
    `<!doctype html><html data-theme="${theme}"><head><style>${css}</style></head><body><div id="stage" style="position:relative"></div></body></html>`,
  );
  return page;
}

// 1. Type styles at the three widths
for (const width of [390, 768, 1024]) {
  const page = await openPage({ width });
  const rows = await page.evaluate(
    (classes) => {
      const stage = document.getElementById('stage');
      return classes.map((c) => {
        const el = document.createElement('span');
        el.className = c;
        el.textContent = 'Studio';
        stage.appendChild(el);
        const s = getComputedStyle(el);
        return {
          cls: c,
          family: s.fontFamily,
          weight: Number(s.fontWeight),
          size: parseFloat(s.fontSize),
          line: parseFloat(s.lineHeight),
          // A letter spacing of 0 is reported as the keyword "normal".
          tracking: s.letterSpacing === 'normal' ? 0 : parseFloat(s.letterSpacing),
          underline: s.textDecorationLine.includes('underline'),
        };
      });
    },
    textStyles.map((s) => typeClass(s.name)),
  );
  const results = [];
  textStyles.forEach((s, i) => {
    const got = rows[i];
    const b = s.boundVariables;
    const want = {
      family: resolveBound(b.fontFamily, width),
      weight: weightNumber(resolveBound(b.fontStyle, width)),
      size: resolveBound(b.fontSize, width),
      line: resolveBound(b.lineHeight, width),
      tracking: resolveBound(b.letterSpacing, width),
      underline: s.textDecoration === 'UNDERLINE',
    };
    const ok =
      got.family.replace(/"/g, '').startsWith(want.family) &&
      got.weight === want.weight &&
      near(got.size, want.size) &&
      near(got.line, want.line) &&
      near(got.tracking, want.tracking) &&
      got.underline === want.underline;
    results.push({ what: s.name, ok, expected: JSON.stringify(want), got: JSON.stringify(got) });
  });
  check(`Type styles at ${width}px (${modeAt(width)})`, results);
  await page.context().close();
}

// 2. Shadows, Light and Dark
for (const theme of ['light', 'dark']) {
  const page = await openPage({ width: 800, theme });
  const got = await page.evaluate((sizes) => {
    const stage = document.getElementById('stage');
    return sizes.map((size) => {
      const el = document.createElement('div');
      el.className = `shadow-${size}`;
      stage.appendChild(el);
      return getComputedStyle(el).boxShadow;
    });
  }, SHADOWS);
  const results = SHADOWS.map((size, i) => {
    const style = effectStyles.find((s) => s.name === `shadows/${theme}/${size}`);
    const want = [...style.effects].reverse().map((e) => ({
      rgba: hexToRgba(e.color),
      x: e.offset[0],
      y: e.offset[1],
      blur: e.radius,
      spread: e.spread,
    }));
    const layers = got[i].match(/rgba?\([^)]*\) [^,)]*?(?=, rgba?\(|$)/g) ?? [];
    const parsed = layers
      .map((l) => {
        const colour = l
          .match(/rgba?\(([^)]*)\)/)[1]
          .split(',')
          .map(Number);
        const [x, y, blur, spread] = l
          .replace(/rgba?\([^)]*\)/, '')
          .trim()
          .split(/\s+/)
          .map(parseFloat);
        return { rgba: colour.length === 3 ? [...colour, 1] : colour, x, y, blur, spread };
      })
      .filter((l) => !isPlaceholder(l));
    const ok =
      parsed.length === want.length &&
      want.every(
        (w, j) =>
          sameColour(parsed[j].rgba, w.rgba) &&
          ['x', 'y', 'blur', 'spread'].every((k) => near(parsed[j][k], w[k])),
      );
    return { what: `shadow-${size}`, ok, expected: JSON.stringify(want), got: got[i] };
  });
  check(`Shadows, ${theme}`, results);
  await page.context().close();
}

// 3. Focus ring: the line is an outline, the halo a box-shadow, and both merge with an element's own shadow
for (const theme of ['light', 'dark']) {
  const page = await openPage({ width: 800, theme });
  const got = await page.evaluate(() => {
    const stage = document.getElementById('stage');
    const out = {};
    const make = (key, classes) => {
      const el = document.createElement('div');
      el.className = classes;
      el.setAttribute(
        'style',
        'width:120px;height:40px;border-radius:12px;border:1px solid;margin:24px',
      );
      stage.appendChild(el);
      const s = getComputedStyle(el);
      out[key] = {
        outlineWidth: s.outlineWidth,
        outlineStyle: s.outlineStyle,
        outlineOffset: s.outlineOffset,
        outlineColour: s.outlineColor,
        shadow: s.boxShadow,
      };
    };
    make('edge', 'focus-ring-edge');
    make('outside', 'focus-ring-outside');
    make('shadowThenRing', 'shadow-xs focus-ring-edge');
    make('ringThenShadow', 'focus-ring-edge shadow-xs');
    make('shadowOnly', 'shadow-xs');
    return out;
  });
  const line = semColour('Border/Highlight/Focus', theme);
  const halo = semColour('Border/Highlight/Focus Halo', theme);
  const toRgba = (s) => {
    const n = (s.match(/[\d.]+/g) ?? []).map(Number);
    return n.length === 3 ? [...n, 1] : n;
  };
  // The real shadow layers (colour, x, y, blur, spread), without the invisible placeholder.
  const parseLayers = (s) =>
    [...s.matchAll(/(rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g)]
      .map((m) => ({ rgba: toRgba(m[1]), x: +m[2], y: +m[3], blur: +m[4], spread: +m[5] }))
      .filter((l) => !isPlaceholder(l));
  const firstLayer = (s) => parseLayers(s)[0];
  const layers = (s) => parseLayers(s).length;
  const results = [];
  for (const [kind, offset, spread] of [
    ['edge', '-1px', 4],
    ['outside', '2px', 6],
  ]) {
    const g = got[kind];
    const h = firstLayer(g.shadow);
    results.push(
      {
        what: `${kind}: the line is a 1px solid outline at offset ${offset}`,
        ok: g.outlineWidth === '1px' && g.outlineStyle === 'solid' && g.outlineOffset === offset,
        expected: `1px solid ${offset}`,
        got: `${g.outlineWidth} ${g.outlineStyle} ${g.outlineOffset}`,
      },
      {
        what: `${kind}: the line is Border/Highlight/Focus`,
        ok: sameColour(toRgba(g.outlineColour), line),
        expected: line.join(','),
        got: g.outlineColour,
      },
      {
        what: `${kind}: the halo spreads ${spread}px with no offset or blur`,
        ok: !!h && h.spread === spread && h.x === 0 && h.y === 0 && h.blur === 0,
        expected: `0 0 0 ${spread}px`,
        got: g.shadow,
      },
      {
        what: `${kind}: the halo is Border/Highlight/Focus Halo`,
        ok: !!h && sameColour(h.rgba, halo),
        expected: halo.join(','),
        got: g.shadow,
      },
    );
  }
  // A ring on an element with its own shadow keeps both, in either class order.
  results.push(
    {
      what: 'ring + shadow-xs keeps the halo and both shadow layers',
      ok:
        layers(got.shadowThenRing.shadow) === 3 &&
        firstLayer(got.shadowThenRing.shadow)?.spread === 4,
      expected: '3 layers, halo first',
      got: got.shadowThenRing.shadow,
    },
    {
      what: 'the class order does not matter',
      ok: got.shadowThenRing.shadow === got.ringThenShadow.shadow,
      expected: got.shadowThenRing.shadow,
      got: got.ringThenShadow.shadow,
    },
    {
      what: 'a shadow alone has no halo',
      ok: layers(got.shadowOnly.shadow) === 2,
      expected: '2 layers',
      got: got.shadowOnly.shadow,
    },
  );
  check(`Focus ring, ${theme}`, results);
  await page.context().close();
}

// 4. Touch target: a 40px control is hit 4px beyond each edge, and not 9px beyond
{
  const page = await openPage({ width: 800 });
  const got = await page.evaluate(() => {
    const stage = document.getElementById('stage');
    stage.setAttribute('style', 'position:relative;height:400px');
    const make = (id, style) => {
      const el = document.createElement('button');
      el.id = id;
      el.className = 'relative touch-target';
      el.setAttribute('style', `position:absolute;${style}`);
      stage.appendChild(el);
      return el;
    };
    make('wide', 'left:100px;top:100px;width:200px;height:40px');
    make('icon', 'left:100px;top:220px;width:40px;height:40px');
    const hit = (x, y) => document.elementFromPoint(x, y)?.id ?? '';
    const stageBox = stage.getBoundingClientRect();
    const at = (x, y) => hit(stageBox.left + x, stageBox.top + y);
    return {
      wideAbove4: at(200, 96),
      wideAbove9: at(200, 91),
      wideBelow4: at(200, 143),
      wideBelow9: at(200, 149),
      iconLeft4: at(96, 240),
      iconLeft9: at(91, 240),
      iconAbove4: at(120, 216),
      iconAbove9: at(120, 211),
    };
  });
  check('Touch target', [
    {
      what: 'md Button: 4px above and below hits',
      ok: got.wideAbove4 === 'wide' && got.wideBelow4 === 'wide',
      expected: 'wide',
      got: `${got.wideAbove4}/${got.wideBelow4}`,
    },
    {
      what: 'md Button: 9px away misses',
      ok: got.wideAbove9 !== 'wide' && got.wideBelow9 !== 'wide',
      expected: 'not wide',
      got: `${got.wideAbove9}/${got.wideBelow9}`,
    },
    {
      what: 'md IconButton: 4px on each side hits (48 × 48)',
      ok: got.iconLeft4 === 'icon' && got.iconAbove4 === 'icon',
      expected: 'icon',
      got: `${got.iconLeft4}/${got.iconAbove4}`,
    },
    {
      what: 'md IconButton: 9px away misses',
      ok: got.iconLeft9 !== 'icon' && got.iconAbove9 !== 'icon',
      expected: 'not icon',
      got: `${got.iconLeft9}/${got.iconAbove9}`,
    },
  ]);
  await page.context().close();
}

// 5. Reduced motion: durations collapse to duration-fast; the Spinner keeps turning
for (const [motion, want] of [
  ['no-preference', 0.3],
  ['reduce', 0.1],
]) {
  const page = await openPage({ width: 800, reducedMotion: motion });
  const got = await page.evaluate(() => {
    const stage = document.getElementById('stage');
    const a = document.createElement('div');
    a.className = 'duration-slow';
    const b = document.createElement('div');
    b.className = 'animate-spin';
    stage.append(a, b);
    return {
      duration: parseFloat(getComputedStyle(a).transitionDuration),
      spin: parseFloat(getComputedStyle(b).animationDuration),
      name: getComputedStyle(b).animationName,
    };
  });
  check(`Motion, ${motion}`, [
    {
      what: 'duration-slow',
      ok: near(got.duration, want),
      expected: `${want}s`,
      got: `${got.duration}s`,
    },
    {
      what: 'animate-spin still turns once a second',
      ok: near(got.spin, 1) && got.name === 'spin',
      expected: '1s spin',
      got: `${got.spin}s ${got.name}`,
    },
  ]);
  await page.context().close();
}

// 6. Base styles, colour classes and breakpoint variants, in both themes
for (const theme of ['light', 'dark']) {
  for (const width of [390, 768]) {
    const page = await openPage({ width, theme });
    const got = await page.evaluate(() => {
      const stage = document.getElementById('stage');
      const el = document.createElement('div');
      el.className =
        'p-0 md:p-8 bg-neutral-strong text-neutral-subtle border border-neutral-strong icon-highlight-default rounded-md';
      stage.appendChild(el);
      const s = getComputedStyle(el);
      const body = getComputedStyle(document.body);
      return {
        padding: parseFloat(s.paddingLeft),
        bg: s.backgroundColor,
        color: s.color,
        border: s.borderLeftWidth,
        borderColor: s.borderLeftColor,
        radius: s.borderTopLeftRadius,
        bodyFont: body.fontFamily,
        bodySize: parseFloat(body.fontSize),
        bodyLine: parseFloat(body.lineHeight),
        bodyBg: body.backgroundColor,
        bodyColour: body.color,
        scheme: getComputedStyle(document.documentElement).colorScheme,
      };
    });
    const parse = (s) => {
      const n = (s.match(/[\d.]+/g) ?? []).map(Number);
      return n.length === 3 ? [...n, 1] : n;
    };
    check(`Base and colour classes, ${theme} at ${width}px`, [
      {
        what: 'md:p-8 applies from 768px',
        ok: got.padding === (width >= 768 ? 32 : 0),
        expected: width >= 768 ? 32 : 0,
        got: got.padding,
      },
      {
        what: 'bg-neutral-strong',
        ok: sameColour(parse(got.bg), semColour('Background/Neutral/Strong', theme)),
        expected: semColour('Background/Neutral/Strong', theme).join(','),
        got: got.bg,
      },
      {
        what: 'text-neutral-subtle',
        ok: sameColour(parse(got.color), semColour('Text/Neutral/Subtle', theme)),
        expected: semColour('Text/Neutral/Subtle', theme).join(','),
        got: got.color,
      },
      {
        what: 'border is 1px, border-neutral-strong',
        ok:
          got.border === '1px' &&
          sameColour(parse(got.borderColor), semColour('Border/Neutral/Strong', theme)),
        expected: '1px',
        got: `${got.border} ${got.borderColor}`,
      },
      { what: 'rounded-md is 12px', ok: got.radius === '12px', expected: '12px', got: got.radius },
      {
        what: 'body: Aileron 16/24 on Surface/Base in Text/Neutral/Default',
        ok:
          got.bodyFont.startsWith('Aileron') &&
          got.bodySize === 16 &&
          got.bodyLine === 24 &&
          sameColour(parse(got.bodyBg), semColour('Surface/Base', theme)) &&
          sameColour(parse(got.bodyColour), semColour('Text/Neutral/Default', theme)),
        expected: 'Aileron 16/24',
        got: `${got.bodyFont} ${got.bodySize}/${got.bodyLine} ${got.bodyBg} ${got.bodyColour}`,
      },
      {
        what: 'color-scheme follows the theme',
        ok: got.scheme === theme,
        expected: theme,
        got: got.scheme,
      },
    ]);
    await page.context().close();
  }
}

// 6b. Opacity and z-index: the seven classes draw the token values
{
  const page = await openPage({ width: 800 });
  const got = await page.evaluate(() => {
    const read = (cls, prop) => {
      const el = document.createElement('div');
      el.className = `relative ${cls}`;
      document.getElementById('stage').appendChild(el);
      return getComputedStyle(el)[prop];
    };
    return {
      opacity: ['opacity-0', 'opacity-100'].map((c) => read(c, 'opacity')),
      zIndex: ['z-base', 'z-sticky', 'z-overlay', 'z-popover', 'z-tooltip'].map((c) =>
        read(c, 'zIndex'),
      ),
    };
  });
  check('Opacity and z-index classes', [
    {
      what: 'opacity-0 is 0 and opacity-100 is 1',
      ok: got.opacity.join() === '0,1',
      expected: '0,1',
      got: got.opacity.join(),
    },
    {
      what: 'z-base to z-tooltip are 0, 100, 200, 300, 400',
      ok: got.zIndex.join() === '0,100,200,300,400',
      expected: '0,100,200,300,400',
      got: got.zIndex.join(),
    },
  ]);
  await page.context().close();
}

// 7. Fonts: every face loads from the files in the repo
{
  const page = await openPage({ width: 800 });
  const got = await page.evaluate(
    async (faces) => {
      const out = [];
      for (const [family, weight] of faces) {
        const loaded = await document.fonts.load(`${weight} 16px "${family}"`);
        out.push({ family, weight, loaded: loaded.length, status: loaded[0]?.status });
      }
      return out;
    },
    [...new Set(textStyles.map((s) => `${s.fontFamily}|${weightNumber(s.fontStyle)}`))].map((k) =>
      k.split('|'),
    ),
  );
  check(
    'Fonts load',
    got.map((g) => ({
      what: `${g.family} ${g.weight}`,
      ok: g.loaded === 1 && g.status === 'loaded',
      expected: 'loaded',
      got: `${g.loaded} face, ${g.status}`,
    })),
  );
  await page.context().close();
}

await browser.close();
server.close();
console.log(failures ? `\n${failures} of ${total} checks failed` : `\nAll ${total} checks passed`);
process.exit(failures ? 1 : 0);
