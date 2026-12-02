// The strict-token lint rules, tested on small snippets: what they must catch and what they
// must leave alone. Run with: pnpm tokens:check
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';

const root = path.resolve(import.meta.dirname, '../..');
const eslint = new ESLint({ cwd: root });
const filePath = path.join(root, 'packages/ui/src/snippet.tsx');

// The messages ESLint gives for a snippet of TSX.
async function lintTsx(code) {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.map((m) => m.message);
}
const classes = (list) => `export const x = ${JSON.stringify(list)};`;

test.describe('ESLint: Tailwind classes that are not tokens', () => {
  const bad = {
    'arbitrary value': 'p-[13px]',
    'arbitrary colour': 'bg-[#fff]',
    'arbitrary value behind a variant': 'md:w-[calc(100%-4px)]',
    'arbitrary curve': 'ease-[cubic-bezier(0.1,0.2,0.3,1)]',
    'negative arbitrary value': '-mt-[3px]',
    'arbitrary property': '[mask-type:luminance]',
    'arbitrary variant': '[&>svg]:size-4',
    'numeric duration': 'duration-150',
    'numeric delay behind a variant': 'hover:delay-300',
    'a raw 1px class': 'p-px',
    'a raw 1px class on a size': 'md:size-px',
    'border width 3': 'border-3',
    'border width on a side': 'border-t-5',
    'divide width 8': 'divide-x-8',
    'ring width': 'ring-2',
    'outline width': 'outline-2',
    'opacity 50': 'opacity-50',
    'opacity 5 behind a variant': 'hover:opacity-5',
    'opacity 10': 'opacity-10',
    'an opacity modifier on a background': 'bg-neutral-base/50',
    'an opacity modifier on text': 'md:text-neutral-default/20',
    'z-index 10': 'z-10',
    'z-index 0': 'z-0',
    'a negative z-index': '-z-10',
  };
  for (const [what, cls] of Object.entries(bad)) {
    test(`catches ${what} (${cls})`, async () => {
      assert.equal((await lintTsx(classes([`flex ${cls} gap-4`]))).length, 1);
    });
  }

  test('catches classes inside template strings', async () => {
    assert.equal((await lintTsx('export const x = `flex ${"a"} w-[10px]`;')).length, 1);
  });

  test('catches inline styles', async () => {
    const messages = await lintTsx('export const A = () => <div style={{ color: "red" }} />;');
    assert.equal(messages.length, 1);
    assert.match(messages[0], /Inline styles are not allowed/);
  });

  test('leaves the token classes alone', async () => {
    const good = [
      'p-4 md:bg-neutral-base text-neutral-subtle',
      'border-1 border-2 border-4 border-t-2 divide-x-2 border-neutral-strong',
      'duration-fast ease-standard delay-tooltip motion-safe:transition-colors',
      'opacity-0 opacity-100 md:opacity-0 z-base z-sticky z-overlay z-popover z-tooltip',
      'w-1/2 basis-1/3 bg-neutral-base text-neutral-default',
      'focus-ring-edge data-focus-visible:focus-ring-outside touch-target relative',
      'body-md-regular heading-2xl-bold shadow-md blur-raised icon-neutral-default',
    ];
    assert.deepEqual(await lintTsx(classes(good)), []);
  });

  test('leaves ordinary prose alone', async () => {
    const prose = [
      'Adds a border when focused',
      'See [docs] for details: a list [1, 2]',
      'a ring of keys',
    ];
    assert.deepEqual(await lintTsx(classes(prose)), []);
  });
});

test.describe('Stylelint: no raw values in hand-written CSS', () => {
  async function lintCss(code) {
    const { results } = await stylelint.lint({
      code,
      codeFilename: path.join(root, 'packages/ui/src/styles/snippet.css'),
      cwd: root,
    });
    return results[0].warnings.map((w) => w.text);
  }

  const bad = {
    'a raw px length': '.a { padding: 13px; }',
    'a raw rem length': '.a { margin: 1.5rem; }',
    'a raw em length': '.a { font-size: 1em; }',
    'a hex colour': '.a { color: #fff; }',
    'an rgb colour': '.a { background: rgb(0 0 0 / 50%); }',
    'a named colour': '.a { border: 0 solid red; }',
    'a raw duration': '.a { transition-duration: 150ms; }',
    'a raw curve': '.a { transition-timing-function: cubic-bezier(0.1, 0.2, 0.3, 1); }',
    'a keyword curve': '.a { transition: opacity var(--duration-fast) ease-in-out; }',
  };
  for (const [what, css] of Object.entries(bad)) {
    test(`catches ${what}`, async () => {
      assert.equal((await lintCss(css)).length, 1);
    });
  }

  test('leaves tokens, zero, percentages and keywords alone', async () => {
    const good = `.a {
      padding: 0; width: 100%; translate: -50% -50%; display: flex;
      color: var(--color-text-neutral-default);
      height: calc(var(--spacing) * 12);
      transition: opacity var(--duration-fast) var(--ease-standard);
      outline: var(--border-width-1) solid transparent;
    }`;
    assert.deepEqual(await lintCss(good), []);
  });

  test('allows an exception only with a stated reason, and reports one that is not needed', async () => {
    const needless =
      '/* stylelint-disable-next-line declaration-property-value-disallowed-list -- not needed */\n.a { padding: 0; }';
    assert.equal((await lintCss(needless)).length, 1);
    const used =
      '/* stylelint-disable-next-line declaration-property-value-disallowed-list -- Figma: 2px gap */\n.a { margin: 2px; }';
    assert.deepEqual(await lintCss(used), []);
  });
});
