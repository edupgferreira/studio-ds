// Checks on the icon library export and the custom Pix icon. Run with: pnpm tokens:check
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const icons = JSON.parse(read('docs/handoff/tokens/icons.json'));
// lucide-react belongs to packages/ui, so load it from there.
const lucide = createRequire(path.join(root, 'packages/ui/package.json'))('lucide-react');

test.describe('icon library', () => {
  test('has 119 Lucide icons and three custom icons, as in Figma', () => {
    assert.equal(icons.lucide.length, 119);
    assert.deepEqual(
      icons.custom.map((c) => c.name),
      ['pix', 'linkedin', 'instagram'],
    );
    assert.deepEqual(icons.sizes, [16, 20, 24, 32, 48]);
  });

  test('names are unique', () => {
    const names = [...icons.lucide.map((i) => i.name), ...icons.custom.map((i) => i.name)];
    assert.equal(new Set(names).size, names.length);
  });

  test('every icon name is its Lucide component name in kebab-case', () => {
    const kebab = (c) =>
      c
        .replace(/([a-z])([A-Z0-9])/g, '$1-$2')
        .replace(/([0-9])([A-Z])/g, '$1-$2')
        .toLowerCase();
    for (const i of icons.lucide) assert.equal(i.name, kebab(i.component), i.component);
  });

  test('every Lucide component exists in the installed lucide-react', () => {
    const missing = icons.lucide.filter((i) => !(i.component in lucide)).map((i) => i.component);
    assert.deepEqual(missing, []);
  });

  test('the generated file imports each of them, once', () => {
    const ts = read('packages/ui/src/foundations/icons.generated.ts');
    for (const i of icons.lucide) {
      assert.equal(
        ts.match(new RegExp(`\\{ name: '${i.name}', component: ${i.component} \\}`, 'g'))?.length,
        1,
        i.name,
      );
    }
  });
});

test.describe('Pix', () => {
  const svg = read('docs/handoff/icons/pix.svg');
  const tsx = read('packages/ui/src/icons/Pix.tsx');
  const paths = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);

  test('the component draws exactly the three paths of the Figma SVG', () => {
    assert.equal(paths.length, 3);
    for (const d of paths)
      assert.ok(tsx.includes(`d="${d}"`), `path ${d.slice(0, 24)}… is in Pix.tsx`);
    assert.equal((tsx.match(/<path\b/g) ?? []).length, 3);
  });

  test('it is drawn on the 24px grid, takes size and color like a Lucide icon, and is decorative unless labelled', () => {
    assert.match(svg, /viewBox="0 0 24 24"/);
    assert.match(tsx, /viewBox="0 0 24 24"/);
    assert.match(tsx, /size = 24/);
    assert.match(tsx, /color = 'currentColor'/);
    assert.match(tsx, /aria-hidden=\{labelled \? undefined : true\}/);
  });

  test('is exported from the package', () => {
    assert.match(read('packages/ui/src/index.ts'), /export \{ Pix \} from '\.\/icons\/Pix'/);
  });
});

for (const [name, count] of [
  ['Linkedin', 4],
  ['Instagram', 3],
]) {
  test.describe(name, () => {
    const svg = read(`docs/handoff/icons/${name.toLowerCase()}.svg`);
    const tsx = read(`packages/ui/src/icons/${name}.tsx`);
    const paths = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);

    test(`the component draws exactly the ${count} paths of the Figma SVG`, () => {
      assert.equal(paths.length, count);
      for (const d of paths)
        assert.ok(tsx.includes(`d="${d}"`), `path ${d.slice(0, 24)}… is in ${name}.tsx`);
      assert.equal((tsx.match(/<path\b/g) ?? []).length, count);
      assert.equal(
        (tsx.match(/fillRule="evenodd"/g) ?? []).length,
        (svg.match(/fill-rule="evenodd"/g) ?? []).length,
      );
    });

    test('it is drawn on the 24px grid, takes size and color like a Lucide icon, and is decorative unless labelled', () => {
      assert.match(svg, /viewBox="0 0 24 24"/);
      assert.match(tsx, /viewBox="0 0 24 24"/);
      assert.match(tsx, /size = 24/);
      assert.match(tsx, /color = 'currentColor'/);
      assert.match(tsx, /aria-hidden=\{labelled \? undefined : true\}/);
    });

    test('is exported from the package', () => {
      assert.ok(
        read('packages/ui/src/index.ts').includes(`export { ${name} } from './icons/${name}';`),
      );
    });
  });
}
