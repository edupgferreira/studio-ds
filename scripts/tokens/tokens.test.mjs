// Checks on the exported Figma tokens in docs/handoff/tokens/.
// Run with: pnpm tokens:check
//
// They prove the export is complete and consistent (so the token build can trust it), and they
// list the gaps that still need a decision in Figma.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const data = read('docs/handoff/tokens/variables.json');
const textStyles = read('docs/handoff/tokens/text-styles.json');
const effectStyles = read('docs/handoff/tokens/effect-styles.json');

const collection = (name) => data.collections.find((c) => c.name === name);
const primitive = collection('Primitive');
const semantic = collection('Semantic');
const layout = collection('Layout');
const byName = (c) => new Map(c.variables.map((v) => [v.name, v]));
const prim = byName(primitive);
const sem = byName(semantic);
const lay = byName(layout);
const allVariables = data.collections.flatMap((c) =>
  c.variables.map((v) => ({ ...v, collection: c.name })),
);

// Value of a Primitive variable (single mode), following aliases.
const primValue = (name) => {
  const v = prim.get(name);
  assert.ok(v, `Primitive variable "${name}" exists`);
  const x = v.valuesByMode.Global;
  return x && typeof x === 'object' ? primValue(x.alias) : x;
};
// Value of a Layout variable in a mode, following the alias into Primitive.
const layoutValue = (name, mode) => {
  const x = lay.get(name).valuesByMode[mode];
  return x && typeof x === 'object' ? primValue(x.alias) : x;
};
const close = (a, b) => Math.abs(a - b) < 0.005;

test.describe('inventory', () => {
  test('collections, modes and counts match Figma', () => {
    assert.deepEqual(
      data.collections.map((c) => [c.name, c.modes, c.variables.length]),
      [
        ['Primitive', ['Global'], 235],
        ['Semantic', ['Light', 'Dark'], 112],
        ['Layout', ['base', 'md', 'lg'], 14],
      ],
    );
    assert.equal(textStyles.length, 32);
    assert.equal(effectStyles.length, 18);
  });

  test('primitive groups have the expected sizes', () => {
    const groups = {};
    for (const v of primitive.variables) {
      const g = v.name
        .split('/')
        .slice(0, v.name.split('/').length > 2 ? 2 : 1)
        .join('/');
      groups[g] = (groups[g] ?? 0) + 1;
    }
    assert.deepEqual(groups, {
      'Typography/Font family': 3,
      'Typography/Font size': 9,
      'Typography/Font weight': 4,
      'Typography/Line height': 9,
      'Typography/Letter spacing': 7,
      'Color/Neutral': 26,
      'Color/Green': 12,
      'Color/Amber': 12,
      'Color/Red': 12,
      'Color/Blue': 12,
      'Color/Violet': 12,
      'Color/Orchid': 12,
      Sizing: 9,
      Spacing: 22,
      'Border radius': 8,
      'Border width': 3,
      Breakpoint: 4,
      Container: 5,
      'Color/Alpha': 34,
      Blur: 4,
      Duration: 4,
      Easing: 4,
      Delay: 1,
      Opacity: 2,
      'Z-index': 5,
    });
  });
});

test.describe('variables', () => {
  test('names are unique inside each collection', () => {
    for (const c of data.collections) {
      assert.equal(new Set(c.variables.map((v) => v.name)).size, c.variables.length, c.name);
    }
  });

  test('every variable has a value in every mode, of the right type', () => {
    for (const c of data.collections) {
      for (const v of c.variables) {
        assert.deepEqual(Object.keys(v.valuesByMode), c.modes, `${c.name}/${v.name} modes`);
        for (const x of Object.values(v.valuesByMode)) {
          if (x && typeof x === 'object') continue; // alias, checked below
          if (v.type === 'COLOR') assert.match(x, /^#[0-9a-f]{6}([0-9a-f]{2})?$/, v.name);
          if (v.type === 'FLOAT') assert.equal(typeof x, 'number', v.name);
          if (v.type === 'STRING') assert.equal(typeof x, 'string', v.name);
        }
      }
    }
  });

  test('every alias resolves to a Primitive variable of the same type', () => {
    for (const c of [semantic, layout]) {
      for (const v of c.variables) {
        for (const [mode, x] of Object.entries(v.valuesByMode)) {
          if (!x || typeof x !== 'object') continue;
          const target = prim.get(x.alias);
          assert.ok(target, `${c.name}/${v.name} (${mode}) → "${x.alias}" exists in Primitive`);
          assert.equal(target.type, v.type, `${v.name} → ${x.alias} has the same type`);
        }
      }
    }
    for (const v of primitive.variables) {
      for (const x of Object.values(v.valuesByMode)) {
        assert.ok(
          !x || typeof x !== 'object',
          `Primitive/${v.name} holds a raw value, not an alias`,
        );
      }
    }
  });

  test('Semantic colours point at Primitives (only the focus halo is a raw value)', () => {
    const raw = [];
    for (const v of semantic.variables) {
      for (const [mode, x] of Object.entries(v.valuesByMode)) {
        if (typeof x === 'string') raw.push(`${v.name} (${mode})`);
      }
    }
    assert.deepEqual(raw, [
      'Border/Highlight/Focus Halo (Light)',
      'Border/Highlight/Focus Halo (Dark)',
    ]);
  });

  test('every variable has a WEB code syntax, and the CSS names are unique', () => {
    const seen = new Map();
    for (const v of allVariables) {
      const web = v.codeSyntax.WEB;
      assert.ok(web, `${v.collection}/${v.name} has a WEB code syntax`);
      const name = web.match(/^var\((--[a-z0-9-]+)\)$/)?.[1];
      if (!name) continue; // calc() and raw values, listed in "gaps" below
      assert.ok(!seen.has(name), `${name} is used by both ${seen.get(name)} and ${v.name}`);
      seen.set(name, `${v.collection}/${v.name}`);
    }
    assert.ok(seen.size > 300);
  });

  test('every variable is described (the description is the spec)', () => {
    for (const v of allVariables) assert.ok(v.description.length > 0, v.name);
  });

  test('descriptions are unescaped', () => {
    for (const v of allVariables)
      assert.doesNotMatch(v.description, /&(#\d+|gt|lt|amp|quot);/, v.name);
  });

  test('--spacing is defined once, as 4px, and Spacing and Sizing follow that step', () => {
    const unit = prim.get('Spacing/space-unit');
    assert.ok(unit, 'Spacing/space-unit exists');
    assert.equal(unit.codeSyntax.WEB, 'var(--spacing)');
    assert.equal(unit.valuesByMode.Global, 4);
    assert.deepEqual(unit.scopes, [], 'code only: not offered in any Figma picker');
    const step = unit.valuesByMode.Global;
    const users = primitive.variables.filter(
      (x) => /^(Spacing|Sizing)\//.test(x.name) && x !== unit,
    );
    assert.equal(users.length, 30);
    for (const v of users) {
      const n = Number(v.codeSyntax.WEB.match(/^calc\(var\(--spacing\) \* (\d+)\)$/)?.[1]);
      assert.ok(Number.isInteger(n), `${v.name} code syntax is calc(var(--spacing) * N)`);
      assert.equal(v.valuesByMode.Global, n * step, v.name);
    }
    for (let n = 0; n <= 20; n++) assert.equal(primValue(`Spacing/space-${n}`), n * step);
  });

  test('border widths have CSS variables and the values 1, 2 and 4', () => {
    for (const n of [1, 2, 4]) {
      const v = prim.get(`Border width/border-width-${n}`);
      assert.equal(v.codeSyntax.WEB, `var(--border-width-${n})`);
      assert.equal(v.valuesByMode.Global, n);
    }
  });

  test('breakpoints, containers and radius are the documented values', () => {
    assert.deepEqual(
      ['sm', 'md', 'lg', 'xl'].map((k) => primValue(`Breakpoint/breakpoint-${k}`)),
      [640, 768, 1024, 1280],
    );
    assert.deepEqual(
      ['xs', 'sm', 'md', 'lg', 'page'].map((k) => primValue(`Container/container-${k}`)),
      [240, 400, 560, 720, 1280],
    );
    assert.deepEqual(
      ['none', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', 'full'].map((k) =>
        primValue(`Border radius/radius-${k}`),
      ),
      [0, 4, 8, 12, 16, 24, 32, 999],
    );
  });

  test('Layout: the page grid is 4 / 8 / 12 columns with 16 / 32 / 32 margins', () => {
    assert.deepEqual(
      ['base', 'md', 'lg'].map((m) => layoutValue('columns', m)),
      [4, 8, 12],
    );
    assert.deepEqual(
      ['base', 'md', 'lg'].map((m) => layoutValue('margin', m)),
      [16, 32, 32],
    );
    assert.deepEqual(
      ['base', 'md', 'lg'].map((m) => layoutValue('gutter', m)),
      [16, 16, 24],
    );
    assert.deepEqual(
      ['base', 'md', 'lg'].map((m) => layoutValue('Field/field-md/font-size', m)),
      [16, 14, 14],
    );
  });

  test('Motion tokens match decision 021', () => {
    assert.deepEqual(
      ['fast', 'moderate', 'slow', 'slower'].map((k) => primValue(`Duration/duration-${k}`)),
      [100, 200, 300, 400],
    );
    assert.deepEqual(
      ['standard', 'enter', 'exit', 'expressive'].map((k) => primValue(`Easing/ease-${k}`)),
      [
        'cubic-bezier(0.2, 0, 0, 1)',
        'cubic-bezier(0, 0, 0, 1)',
        'cubic-bezier(0.3, 0, 1, 1)',
        'cubic-bezier(0.4, 0.14, 0.3, 1)',
      ],
    );
    assert.equal(primValue('Delay/delay-tooltip'), 700);
  });

  test('colour ramps are complete', () => {
    for (const hue of ['Green', 'Amber', 'Red', 'Blue', 'Violet', 'Orchid']) {
      for (const step of [25, 50, 75, 100, 200, 300, 400, 500, 600, 700, 800, 900]) {
        assert.ok(prim.has(`Color/${hue}/${step}`), `${hue} ${step}`);
      }
    }
    for (const mode of ['Light', 'Dark']) {
      for (const step of [0, 25, 50, 75, 100, 200, 300, 400, 500, 600, 700, 800, 900]) {
        assert.ok(prim.has(`Color/Neutral/${mode}/${step}`), `Neutral ${mode} ${step}`);
      }
    }
  });

  test('Semantic Light and Dark differ where the docs say they do', () => {
    const same = semantic.variables.filter(
      (v) => JSON.stringify(v.valuesByMode.Light) === JSON.stringify(v.valuesByMode.Dark),
    );
    // Solid fills and a few shared tokens use one value in both modes.
    assert.ok(
      same.length > 10 && same.length < 60,
      `${same.length} tokens are the same in both modes`,
    );
    assert.notDeepEqual(
      sem.get('Surface/Base').valuesByMode.Light,
      sem.get('Surface/Base').valuesByMode.Dark,
    );
  });
});

test.describe('text styles', () => {
  const resolveBound = (name, mode = 'base') =>
    prim.has(name) ? primValue(name) : layoutValue(name, mode);

  test('every bound variable exists', () => {
    for (const s of textStyles) {
      for (const [prop, name] of Object.entries(s.boundVariables)) {
        assert.ok(prim.has(name) || lay.has(name), `${s.name}.${prop} → ${name}`);
      }
    }
  });

  test('every style is fully bound to variables (no loose values)', () => {
    for (const s of textStyles) {
      assert.deepEqual(
        Object.keys(s.boundVariables).sort(),
        ['fontFamily', 'fontSize', 'fontStyle', 'letterSpacing', 'lineHeight'],
        s.name,
      );
    }
  });

  test('the style values equal their variables (Layout styles use the base mode)', () => {
    for (const s of textStyles) {
      const b = s.boundVariables;
      assert.equal(resolveBound(b.fontFamily), s.fontFamily, `${s.name} family`);
      assert.equal(resolveBound(b.fontStyle), s.fontStyle, `${s.name} weight`);
      assert.equal(resolveBound(b.fontSize), s.fontSize, `${s.name} size`);
      assert.equal(resolveBound(b.lineHeight), s.lineHeight.value, `${s.name} line height`);
      assert.ok(close(resolveBound(b.letterSpacing), s.letterSpacing.value), `${s.name} tracking`);
      assert.equal(s.lineHeight.unit, 'PIXELS');
      assert.equal(s.letterSpacing.unit, 'PIXELS');
    }
  });

  test('names follow group/size-weight and are unique', () => {
    assert.equal(new Set(textStyles.map((s) => s.name)).size, 32);
    assert.deepEqual([...new Set(textStyles.map((s) => s.name.split('/')[0]))].sort(), [
      'body',
      'code',
      'detail',
      'display',
      'field',
      'heading',
      'link',
    ]);
  });

  test('no text style carries paragraph spacing or indent (decision 028)', () => {
    for (const s of textStyles) {
      assert.equal(s.paragraphSpacing, 0, `${s.name} paragraph spacing`);
    }
  });

  test('links are underlined, and nothing else is', () => {
    for (const s of textStyles) {
      assert.equal(s.textDecoration, s.name.startsWith('link/') ? 'UNDERLINE' : 'NONE', s.name);
    }
  });

  test('fonts used: families, weights and sizes', () => {
    const used = {};
    for (const s of textStyles) (used[s.fontFamily] ??= new Set()).add(s.fontStyle);
    assert.deepEqual(Object.fromEntries(Object.entries(used).map(([k, v]) => [k, [...v].sort()])), {
      Aileron: ['Bold', 'Light', 'Regular', 'SemiBold'],
      'Familjen Grotesk': ['SemiBold'],
      'Source Code Pro': ['Regular'],
    });
  });
});

test.describe('effect styles', () => {
  test('names are shadows/{light,dark}/{xs..xl} and blur/{light,dark}/{bar,raised,floating,scrim}', () => {
    const names = effectStyles.map((s) => s.name).sort();
    const expected = [
      ...['light', 'dark'].flatMap((m) =>
        ['xs', 'sm', 'md', 'lg', 'xl'].map((s) => `shadows/${m}/${s}`),
      ),
      ...['light', 'dark'].flatMap((m) =>
        ['bar', 'raised', 'floating', 'scrim'].map((s) => `blur/${m}/${s}`),
      ),
    ].sort();
    assert.deepEqual(names, expected);
  });

  test('every shadow colour and blur radius equals the variable bound to it', () => {
    for (const s of effectStyles) {
      for (const e of s.effects) {
        const b = e.boundVariables;
        if (e.type === 'DROP_SHADOW') {
          assert.ok(b.color, `${s.name} shadow colour is bound`);
          assert.equal(primValue(b.color), e.color, `${s.name} ${b.color}`);
        } else {
          assert.equal(e.type, 'BACKGROUND_BLUR');
          assert.ok(b.radius, `${s.name} blur radius is bound`);
          assert.equal(primValue(b.radius), e.radius, `${s.name} ${b.radius}`);
        }
      }
    }
  });

  test('dark shadows are heavier than light ones at every size', () => {
    const alpha = (hex) => parseInt(hex.slice(7, 9), 16);
    for (const size of ['xs', 'sm', 'md', 'lg', 'xl']) {
      const light = effectStyles.find((s) => s.name === `shadows/light/${size}`).effects[0];
      const dark = effectStyles.find((s) => s.name === `shadows/dark/${size}`).effects[0];
      assert.ok(alpha(dark.color) > alpha(light.color), size);
      assert.equal(dark.radius, light.radius, `${size} radius`);
    }
  });
});

test.describe('fonts in the repo', () => {
  const fonts = path.join(root, 'packages/ui/src/fonts');

  test('Aileron has the four weights the text styles use, plus its licence', () => {
    for (const w of ['Light', 'Regular', 'SemiBold', 'Bold']) {
      assert.ok(
        fs.existsSync(path.join(fonts, 'aileron', `Aileron-${w}.woff2`)),
        `Aileron-${w}.woff2`,
      );
    }
    assert.ok(fs.existsSync(path.join(fonts, 'aileron/LICENSE.txt')));
  });

  test('Source Code Pro has Regular, plus its licence', () => {
    assert.ok(fs.existsSync(path.join(fonts, 'source-code-pro/SourceCodePro-Regular.woff2')));
    assert.ok(fs.existsSync(path.join(fonts, 'source-code-pro/OFL.txt')));
  });

  test('Familjen Grotesk SemiBold (display styles) is there, plus its licence', () => {
    const dir = path.join(fonts, 'familjen-grotesk');
    assert.ok(fs.existsSync(path.join(dir, 'FamiljenGrotesk-SemiBold.woff2')));
    assert.ok(fs.existsSync(path.join(dir, 'OFL.txt')));
  });
});

// Every code syntax must be something the token build can write to CSS: a CSS variable,
// or a calc() that only uses --spacing. Anything else (a raw `1px`) is a gap to fix in Figma.
test.describe('every variable can become a CSS variable', () => {
  test('no raw values and no calc() on an undefined variable', () => {
    const defined = new Set(
      allVariables
        .map((v) => v.codeSyntax.WEB.match(/^var\((--[a-z0-9-]+)\)$/)?.[1])
        .filter(Boolean),
    );
    for (const v of allVariables) {
      const web = v.codeSyntax.WEB;
      if (/^var\(--[a-z0-9-]+\)$/.test(web)) continue;
      const used = [...web.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]);
      assert.ok(used.length > 0, `${v.name}: "${web}" has no CSS variable`);
      for (const name of used)
        assert.ok(defined.has(name), `${v.name} uses ${name}, which no variable defines`);
    }
  });
});

test.describe('Layout mode order (decision 084)', () => {
  // Figma lists Layout as lg, md, base. Code is mobile-first, so the export writes the values by
  // mode name in base, md, lg order and ingest reads them in that order. If either slips, every
  // Layout value would land in the wrong media query.
  const exportSource = fs.readFileSync(
    path.join(root, 'docs/handoff/tokens/figma-export.js'),
    'utf8',
  );
  const ingestSource = fs.readFileSync(path.join(root, 'scripts/tokens/ingest.mjs'), 'utf8');

  test('the export writes Layout values by mode name in base, md, lg order', () => {
    const order = exportSource.match(/Layout:\s*\[([^\]]*)\]/);
    assert.ok(order, 'figma-export.js sets an ORDER for Layout');
    assert.deepEqual(
      [...order[1].matchAll(/'([^']+)'/g)].map((m) => m[1]),
      ['base', 'md', 'lg'],
    );
    assert.match(
      exportSource,
      /col\.modes\.find\(\(x\) => x\.name === name\)/,
      'modes are found by name',
    );
  });

  test('ingest reads Layout in the same order, and the saved export agrees', () => {
    const modes = ingestSource.match(/name: 'Layout'[^}]*modes: \[([^\]]*)\]/);
    assert.ok(modes, 'ingest.mjs lists the Layout modes');
    assert.deepEqual(
      [...modes[1].matchAll(/'([^']+)'/g)].map((m) => m[1]),
      ['base', 'md', 'lg'],
    );
    assert.deepEqual(layout.modes, ['base', 'md', 'lg']);
  });

  test('the base column holds the phone values, so the order cannot have flipped', () => {
    const at = (name, mode) => lay.get(name).valuesByMode[mode];
    assert.deepEqual(
      ['base', 'md', 'lg'].map((m) => at('margin', m).alias),
      ['Spacing/space-4', 'Spacing/space-8', 'Spacing/space-8'],
    );
    assert.deepEqual(
      ['base', 'md', 'lg'].map((m) => at('columns', m)),
      [4, 8, 12],
    );
    assert.deepEqual(
      ['base', 'md', 'lg'].map((m) => layoutValue('Field/field-md/font-size', m)),
      [16, 14, 14],
    );
  });
});
