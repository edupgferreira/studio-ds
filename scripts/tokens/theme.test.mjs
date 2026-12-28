// Checks on the Tailwind theme, compiled for real with Tailwind v4 (@tailwindcss/node).
// Run with: pnpm tokens:check
//
// Two questions: does every Studio DS token have its class, and does anything from Tailwind's
// default theme exist? The expected classes are worked out here from the Figma export, separately
// from the code that generates the theme, so the two can disagree and be caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { compile } from '@tailwindcss/node';
import { transform } from 'lightningcss';
import { buildAll } from './run.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const stylesDir = path.join(root, 'packages/ui/src/styles');
const readJson = (f) =>
  JSON.parse(fs.readFileSync(path.join(root, 'docs/handoff/tokens', f), 'utf8'));
const data = readJson('variables.json');
const textStyles = readJson('text-styles.json');
const effectStyles = readJson('effect-styles.json');
const col = (n) => data.collections.find((c) => c.name === n);
const primitive = col('Primitive').variables;
const semantic = col('Semantic').variables;
const cssName = (web) => web.match(/^var\((--[a-z0-9-]+)\)$/)?.[1] ?? null;

// Compile the real entry stylesheet for the given class names. A fresh compiler each time,
// because Tailwind's build() accumulates candidates.
async function build(candidates) {
  const css = fs.readFileSync(path.join(stylesDir, 'index.css'), 'utf8');
  const compiler = await compile(css, { base: stylesDir, onDependency() {} });
  return compiler.build(candidates);
}
const escapeClass = (c) => c.replace(/([:./[\]@])/g, '\\$1');
// The declarations of `.class { … }` (nested rules included), or null when the class doesn't exist.
const rule = (css, cls) => {
  const start = css.indexOf(`.${escapeClass(cls)}`);
  if (start < 0) return null;
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(open + 1, i);
  }
  return null;
};
const has = (css, cls) => rule(css, cls) !== null;

// ─── What each token should give ────────────────────────────────────────────────────────────
// [class, a string its rule must contain]
const expected = [];
const ROLE = {
  bg: ['bg', 'background-color'],
  text: ['text', 'color'],
  icon: ['icon', 'color'],
  border: ['border', 'border-color'],
};
for (const v of semantic) {
  const css = cssName(v.codeSyntax.WEB);
  const m = css.match(/^--color-(surface|bg|text|icon|border)-(.+)$/);
  const [prefix, prop] = m[1] === 'surface' ? ['bg', 'background-color'] : ROLE[m[1]];
  expected.push([`${prefix}-${m[2]}`, `${prop}: var(${css})`]);
}
for (const v of primitive) {
  const css = cssName(v.codeSyntax.WEB);
  const n = v.name.match(/(\d+)$/)?.[1];
  if (/^Spacing\/space-\d+$/.test(v.name))
    expected.push([`p-${n}`, `padding: calc(var(--spacing) * ${n})`]);
  const key = css?.replace(/^--[a-z]+(-weight|-width)?-/, '');
  if (/^Border radius\//.test(v.name))
    expected.push([`rounded-${key}`, `border-radius: var(${css})`]);
  if (/^Typography\/Font size\//.test(v.name))
    expected.push([`text-${css.slice('--text-'.length)}`, `font-size: var(${css})`]);
  if (/^Typography\/Line height\//.test(v.name))
    expected.push([`leading-${css.slice('--leading-'.length)}`, `line-height: var(${css})`]);
  if (/^Typography\/Letter spacing\//.test(v.name))
    expected.push([`tracking-${css.slice('--tracking-'.length)}`, `letter-spacing: var(${css})`]);
  if (/^Typography\/Font weight\//.test(v.name))
    expected.push([`font-${css.slice('--font-weight-'.length)}`, `font-weight: var(${css})`]);
  if (/^Typography\/Font family\//.test(v.name))
    expected.push([`font-${css.slice('--font-'.length)}`, `font-family: var(${css})`]);
  if (/^Container\//.test(v.name))
    expected.push([`max-w-${css.slice('--container-'.length)}`, `max-width: var(${css})`]);
  if (/^Border width\//.test(v.name))
    expected.push([`border-${v.valuesByMode.Global}`, `border-width: var(${css})`]);
  if (/^Duration\//.test(v.name))
    expected.push([
      `duration-${css.slice('--duration-'.length)}`,
      `transition-duration: var(${css})`,
    ]);
  if (/^Delay\//.test(v.name))
    expected.push([`delay-${css.slice('--delay-'.length)}`, `transition-delay: var(${css})`]);
  if (/^Easing\//.test(v.name))
    expected.push([css.slice(2), `transition-timing-function: var(${css})`]);
  if (/^Opacity\//.test(v.name)) expected.push([css.slice(2), `opacity: var(${css})`]);
  if (/^Z-index\//.test(v.name)) expected.push([css.slice(2), `z-index: var(${css})`]);
}
const typeClass = (name) => {
  const parts = name.split('/').flatMap((p) => p.split('-'));
  return parts.filter((p, i) => p !== parts[i - 1]).join('-');
};
const effectNames = effectStyles.map((s) => s.name);

test.describe('generated files', () => {
  test('are up to date: building again gives exactly what is on disk', () => {
    for (const [file, text] of Object.entries(buildAll())) {
      assert.equal(
        fs.readFileSync(path.join(root, file), 'utf8'),
        text,
        `${file}: run pnpm tokens`,
      );
    }
  });

  test('effects.css is valid CSS with Light and Dark shadows from xs to xl', () => {
    const css = fs.readFileSync(path.join(root, 'packages/ui/src/tokens/effects.css'), 'utf8');
    const result = transform({
      filename: 'effects.css',
      code: Buffer.from(css),
      errorRecovery: false,
    });
    assert.equal(result.warnings.length, 0);
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      assert.equal(
        css.match(new RegExp(`--shadow-${size}:`, 'g')).length,
        2,
        `--shadow-${size} in both themes`,
      );
    }
  });

  test('the Storybook viewports sit at the Breakpoint tokens', () => {
    const ts = fs.readFileSync(
      path.join(root, 'packages/ui/.storybook/viewports.generated.ts'),
      'utf8',
    );
    const bp = (k) =>
      primitive.find((v) => v.name === `Breakpoint/breakpoint-${k}`).valuesByMode.Global;
    assert.match(ts, new RegExp(`width: '${bp('md')}px'`));
    assert.match(ts, new RegExp(`width: '${bp('lg')}px'`));
    assert.match(ts, /Phone · 390 \(Figma frame/);
  });
});

test.describe('every token has its class', () => {
  test('colour, spacing, radius, type, container, border width and motion classes', async () => {
    const css = await build(expected.map(([cls]) => cls));
    const missing = [];
    for (const [cls, decl] of expected) {
      const r = rule(css, cls);
      if (r === null || !r.includes(decl)) missing.push(`${cls} → ${decl}`);
    }
    assert.deepEqual(missing, []);
    // 112 colours, 21 spacing, 8 radius, 9 + 9 + 7 type scales, 4 weights, 3 families,
    // 5 containers, 3 border widths, 5 durations, 2 delays, 4 easings, 2 opacities and 5 z-indexes.
    assert.equal(expected.length, 112 + 21 + 8 + 9 + 9 + 7 + 4 + 3 + 5 + 3 + 5 + 2 + 4 + 2 + 5);
  });

  test('the colour roles keep their own namespaces: the same name gives a different token', async () => {
    const css = await build([
      'bg-neutral-strong',
      'border-neutral-strong',
      'bg-neutral-default',
      'text-neutral-default',
      'icon-neutral-default',
    ]);
    assert.match(rule(css, 'bg-neutral-strong'), /var\(--color-bg-neutral-strong\)/);
    assert.match(rule(css, 'border-neutral-strong'), /var\(--color-border-neutral-strong\)/);
    assert.match(rule(css, 'bg-neutral-default'), /var\(--color-bg-neutral-default\)/);
    assert.match(rule(css, 'text-neutral-default'), /var\(--color-text-neutral-default\)/);
    assert.match(rule(css, 'icon-neutral-default'), /var\(--color-icon-neutral-default\)/);
  });

  test('every text style is a utility with its Figma name', async () => {
    const names = textStyles.map((s) => typeClass(s.name));
    assert.equal(new Set(names).size, 34);
    for (const n of [
      'body-lg-regular',
      'body-md-regular',
      'heading-2xl-bold',
      'detail-md-light',
      'link-sm-bold',
      'code-xs-regular',
      'field-md-semibold',
      'display-lg-semibold',
    ]) {
      assert.ok(names.includes(n), n);
    }
    const css = await build(names);
    for (const s of textStyles) {
      const r = rule(css, typeClass(s.name));
      assert.ok(r, `${s.name} has a utility`);
      assert.match(r, /font-family: var\(--font-(sans|mono|display)\)/);
      assert.match(r, /font-weight: var\(--font-weight-(light|regular|semibold|bold)\)/);
      assert.match(r, /font-size: var\(--(text-[a-z0-9]+|(display|field)-[a-z]+-size)\)/);
      assert.match(r, /line-height: var\(--(leading-[a-z0-9]+|(display|field)-[a-z]+-leading)\)/);
      assert.match(r, /letter-spacing: var\(--(tracking-[a-z]+|display-[a-z]+-tracking)\)/);
      assert.equal(
        r.includes('text-decoration-line: underline'),
        s.name.startsWith('link/'),
        s.name,
      );
    }
  });

  test('display and field styles use the Layout variables, so they change size at md', async () => {
    const css = await build([
      'display-lg-semibold',
      'display-sm-semibold',
      'field-md-regular',
      'body-md-regular',
    ]);
    assert.match(rule(css, 'display-lg-semibold'), /font-size: var\(--display-lg-size\)/);
    assert.match(rule(css, 'field-md-regular'), /font-size: var\(--field-md-size\)/);
    assert.match(rule(css, 'body-md-regular'), /font-size: var\(--text-base\)/);
  });

  test('every shadow and blur style is a utility, and Light and Dark share one class', async () => {
    const shadows = ['xs', 'sm', 'md', 'lg', 'xl'].map((s) => `shadow-${s}`);
    const blurs = ['bar', 'raised', 'floating', 'scrim'].map((s) => `blur-${s}`);
    const css = await build([...shadows, ...blurs]);
    for (const s of shadows) {
      // Each sets --shadow-layer and merges it with the focus ring's halo.
      assert.match(rule(css, s), new RegExp(`--shadow-layer: var\\(--${s}\\)`), s);
      assert.match(
        rule(css, s),
        /box-shadow: var\(--focus-halo, 0 0 transparent\), var\(--shadow-layer\)/,
        s,
      );
    }
    assert.match(rule(css, 'blur-bar'), /backdrop-filter: blur\(var\(--blur-lg\)\)/);
    assert.doesNotMatch(rule(css, 'blur-bar'), /shadow/);
    assert.match(
      rule(css, 'blur-raised'),
      /blur\(var\(--blur-md\)\)[\s\S]*--shadow-layer: var\(--shadow-sm\)/,
    );
    assert.match(
      rule(css, 'blur-floating'),
      /blur\(var\(--blur-lg\)\)[\s\S]*--shadow-layer: var\(--shadow-md\)/,
    );
    assert.equal(effectNames.filter((n) => n.startsWith('blur/')).length, 8);
    // blur-scrim: half of Blur/blur-xs (4 in Figma), a blur only, no shadow.
    assert.match(rule(css, 'blur-scrim'), /backdrop-filter: blur\(var\(--blur-xs\)\)/);
    assert.match(rule(css, 'blur-scrim'), /-webkit-backdrop-filter: blur\(var\(--blur-xs\)\)/);
    assert.doesNotMatch(rule(css, 'blur-scrim'), /shadow/);
  });

  test('decision 065: under prefers-reduced-transparency every blur is off and the frosted fills are Surface/Base', async () => {
    const css = await build(['blur-bar', 'blur-raised', 'blur-floating', 'blur-scrim']);
    for (const name of ['bar', 'raised', 'floating', 'scrim']) {
      const r = rule(css, `blur-${name}`);
      assert.match(
        r,
        /@media \(prefers-reduced-transparency: reduce\) \{[^}]*-webkit-backdrop-filter: none;[^}]*backdrop-filter: none;/,
        name,
      );
    }
    const query = css.match(
      /@media \(prefers-reduced-transparency: reduce\) \{\s*:root,\s*\[data-theme="light"\],\s*\[data-theme="dark"\] \{([^}]*)\}/,
    );
    assert.ok(query, 'the reduced-transparency block for the colour tokens');
    const decls = query[1];
    assert.match(decls, /--color-surface-blur: var\(--color-surface-base\)/);
    assert.match(decls, /--color-surface-blur-strong: var\(--color-surface-base\)/);
    // The scrim, Blur Subtle, Blur Subtlest and Blur On Solid stay as they are.
    assert.doesNotMatch(decls, /scrim|blur-subtle|blur-subtlest|blur-on-solid/);
  });

  test('breakpoint variants sit at the Breakpoint tokens', async () => {
    const css = await build(['sm:p-4', 'md:p-4', 'lg:p-4', 'xl:p-4']);
    for (const [k, px] of [
      ['sm', 640],
      ['md', 768],
      ['lg', 1024],
      ['xl', 1280],
    ]) {
      assert.match(css, new RegExp(`@media \\(width >= ${px}px\\) \\{\\s*\\.${k}\\\\:p-4`), k);
    }
  });

  test('the dark variant follows [data-theme="dark"]', async () => {
    const css = await build(['dark:bg-neutral-strong']);
    assert.match(css, /\[data-theme=['"]dark['"]\]/);
  });

  test('animate-spin is one turn per second', async () => {
    const css = await build(['animate-spin']);
    assert.match(rule(css, 'animate-spin'), /animation: var\(--animate-spin\)/);
    assert.match(css, /--animate-spin: spin 1s linear infinite/);
    assert.match(css, /@keyframes spin/);
  });

  test('the focus ring and touch target utilities exist, built on tokens', async () => {
    const css = await build([
      'focus-ring-edge',
      'focus-ring-outside',
      'touch-target',
      'data-focus-visible:focus-ring-outside',
    ]);
    const edge = rule(css, 'focus-ring-edge');
    const outside = rule(css, 'focus-ring-outside');
    for (const r of [edge, outside]) {
      assert.match(
        r,
        /outline: var\(--border-width-1\) solid var\(--color-border-highlight-focus\)/,
      );
      assert.match(r, /box-shadow: var\(--focus-halo\), var\(--shadow-layer, 0 0 transparent\)/);
    }
    assert.match(edge, /outline-offset: calc\(var\(--border-width-1\) \* -1\)/);
    assert.match(
      edge,
      /--focus-halo: 0 0 0 var\(--border-width-4\) var\(--color-border-highlight-focus-halo\)/,
    );
    assert.match(outside, /outline-offset: var\(--focus-ring-offset\)/);
    assert.match(
      outside,
      /--focus-halo: 0 0 0 calc\(var\(--focus-ring-offset\) \+ var\(--border-width-4\)\)\s+var\(--color-border-highlight-focus-halo\)/,
    );
    assert.match(rule(css, 'touch-target'), /calc\(var\(--spacing\) \* 12\)/);
    assert.ok(has(css, 'data-focus-visible:focus-ring-outside'), 'works behind a variant');
  });
});

test.describe("nothing from Tailwind's default theme exists", () => {
  // None of these is a Studio DS token, so none may produce a class.
  const absent = [
    // default palette, white and black
    'bg-red-500',
    'text-gray-900',
    'border-blue-300',
    'bg-white',
    'bg-black',
    'text-white',
    'bg-slate-50',
    // our primitive colours are not exposed, and the role prefix is not repeated
    'bg-violet-500',
    'text-neutral-500',
    'bg-bg-neutral-base',
    'bg-surface-base',
    'text-icon-neutral-default',
    'bg-icon-neutral-default',
    // Tailwind's own names for things we named differently
    'text-md',
    'text-6xl',
    'text-7xl',
    'rounded-3xl',
    'rounded-4xl',
    'shadow-2xs',
    'shadow-2xl',
    'font-serif',
    'font-thin',
    'font-medium',
    'font-extrabold',
    'font-black',
    'leading-tight',
    'leading-snug',
    'leading-loose',
    'tracking-normal',
    'tracking-wider',
    'tracking-widest',
    'max-w-3xl',
    'max-w-7xl',
    'max-w-prose',
    '2xl:p-4',
    'blur-xl',
    'blur-2xl',
    'backdrop-blur-xl',
    'ease-in',
    'ease-out',
    'ease-in-out',
    'animate-ping',
    'animate-pulse',
    'animate-bounce',
    // spacing steps and fractions that are not tokens
    'p-21',
    'p-37',
    'p-0.5',
    'p-3.5',
    'm-100',
    'gap-22',
    'size-24',
    // a text colour that has no token (there is no Text/Neutral/Strong)
    'text-neutral-strong',
  ];

  test('no default class exists', async () => {
    const css = await build(absent);
    const found = absent.filter((c) => has(css, c));
    assert.deepEqual(found, []);
  });

  test('no default font stack, palette or loop reaches the build', async () => {
    const css = await build([
      ...expected.map(([c]) => c),
      ...textStyles.map((s) => typeClass(s.name)),
      'shadow-md',
      'blur-raised',
    ]);
    assert.doesNotMatch(
      css,
      /ui-sans-serif|ui-serif|ui-monospace|system-ui|BlinkMacSystemFont|Segoe UI|Roboto|Helvetica|Arial|Menlo|Consolas|Apple Color Emoji/i,
    );
    assert.doesNotMatch(css, /oklch\(/, "Tailwind's default palette is written in oklch");
    // A theme key that points at itself (--radius-md: var(--radius-md)) would be invalid at run time.
    const selfReferences = [...css.matchAll(/(--[a-z0-9-]+):\s*var\(\1\)/g)].map((m) => m[1]);
    assert.deepEqual(selfReferences, []);
  });

  test("the theme resets Tailwind's defaults, and the default theme file is never imported", () => {
    const generated = fs.readFileSync(path.join(stylesDir, 'theme.generated.css'), 'utf8');
    const theme = fs.readFileSync(path.join(stylesDir, 'theme.css'), 'utf8');
    assert.match(generated, /@theme \{\s*\/\*[^*]*\*\/\s*--\*: initial;/);
    assert.doesNotMatch(
      theme,
      /tailwindcss\/(theme|preflight)\.css|@import 'tailwindcss'|@import "tailwindcss"/,
    );
    assert.match(theme, /@import 'tailwindcss\/utilities\.css' layer\(utilities\)/);
  });

  test('dynamic spacing is off: --spacing is a variable, not a theme key', () => {
    const generated = fs.readFileSync(path.join(stylesDir, 'theme.generated.css'), 'utf8');
    assert.doesNotMatch(generated, /^\s*--spacing:/m);
    assert.equal(generated.match(/^\s*--spacing-\d+:/gm).length, 21);
  });
});

test.describe('fonts', () => {
  const faces = fs.readFileSync(path.join(stylesDir, 'fonts.css'), 'utf8');
  const parsed = [...faces.matchAll(/@font-face \{([\s\S]*?)\}/g)].map((m) => ({
    family: m[1].match(/font-family: '([^']+)'/)[1],
    weight: Number(m[1].match(/font-weight: (\d+)/)[1]),
    file: m[1].match(/url\('([^']+)'\)/)[1],
  }));
  const weightOf = (style) =>
    Number(
      primitive
        .find((v) => v.valuesByMode.Global === style && /Font weight/.test(v.name))
        .description.match(/^(\d+)/)[1],
    );

  test('every family and weight in the text styles has a face, and its file exists', () => {
    const needed = new Set(textStyles.map((s) => `${s.fontFamily}|${weightOf(s.fontStyle)}`));
    for (const key of needed) {
      const [family, weight] = key.split('|');
      const face = parsed.find((f) => f.family === family && f.weight === Number(weight));
      assert.ok(face, `${family} ${weight} has an @font-face`);
      assert.ok(fs.existsSync(path.resolve(stylesDir, face.file)), `${face.file} exists`);
    }
  });

  test('no face is loaded that no text style uses', () => {
    const needed = new Set(textStyles.map((s) => `${s.fontFamily}|${weightOf(s.fontStyle)}`));
    for (const f of parsed)
      assert.ok(needed.has(`${f.family}|${f.weight}`), `${f.family} ${f.weight} is unused`);
    assert.equal(parsed.length, needed.size);
  });

  test('every face swaps in, so text shows while the font loads', () => {
    assert.equal((faces.match(/font-display: swap/g) ?? []).length, parsed.length);
  });
});
