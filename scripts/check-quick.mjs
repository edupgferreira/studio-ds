// The quick check for work in progress: `pnpm check:quick`.
//
// It looks at what changed since the last commit (uncommitted and new files; or since another
// base with `--base=origin/main`) and runs only what that can affect:
//   always            pnpm check (lint, format, token tests) and the type check
//   a component       the generic story checks and that component's own checks, in a real browser
//   the Introduction  its page checks
//   a Foundations page  storybook:check
//   something global  (styles, tokens, utils, the harness, dependencies): it says so and stops short
//                     of the browser; run `pnpm check:full`.
// The full run (`pnpm check:full`) is the gate before a push to main, and it runs in GitHub Actions.
import { execFileSync, spawnSync } from 'node:child_process';

const git = (...args) =>
  execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
const base = process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'HEAD';
const changed = new Set([
  ...git('diff', '--name-only', base),
  ...git('ls-files', '--others', '--exclude-standard'),
]);

// Components that render or depend on another: a change to the first needs the others re-checked.
const DEPENDENTS = {
  Overlay: ['Dialog', 'BottomSheet'],
  Choice: ['Checkbox', 'Radio'],
  Menu: ['Select', 'Autocomplete', 'NavBar'],
  MenuItem: ['Menu', 'Select', 'Autocomplete', 'NavBar'],
  MenuSectionHeader: ['Menu', 'Select', 'Autocomplete'],
  MenuMessage: ['Menu', 'Select', 'Autocomplete'],
  Tag: ['Select'],
  Spinner: ['Button', 'Select', 'Input', 'Autocomplete'],
  CloseButton: ['Input', 'Select', 'Autocomplete', 'Dialog', 'BottomSheet'],
  IconButton: ['NavBar', 'Input', 'ThemeButton'],
  Button: ['Dialog', 'BottomSheet', 'NavBar'],
  Logo: ['NavBar'],
  NavBarItem: ['NavBar'],
  ThemeButton: ['NavBar'],
  Divider: ['Menu', 'NavBar'],
};
const GLOBAL =
  /^(packages\/ui\/(src\/(styles|tokens|utils|fonts|icons)\/|\.storybook\/|package\.json|vite|tsconfig)|scripts\/(storybook|tokens)\/|docs\/handoff\/|package\.json|pnpm-lock|pnpm-workspace|eslint|\.stylelint|stylelint)/;

const tags = new Set();
let global = false;
let foundations = false;
let anyUi = false;
for (const f of changed) {
  const c = f.match(/^packages\/ui\/src\/components\/([^/]+)\//);
  if (c) {
    anyUi = true;
    tags.add(c[1]);
    for (const d of DEPENDENTS[c[1]] ?? []) tags.add(d);
  } else if (/^packages\/ui\/src\/foundations\/Introduction/.test(f)) {
    anyUi = true;
    tags.add('introduction');
  } else if (/^packages\/ui\/src\/foundations\//.test(f)) {
    anyUi = true;
    foundations = true;
  } else if (GLOBAL.test(f)) {
    global = true;
  } else if (/^(packages|apps|scripts)\//.test(f)) {
    anyUi = true;
  }
}

const step = (name, cmd, args) => {
  console.log(`\n▶ ${name}`);
  const started = Date.now();
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  const seconds = Math.round((Date.now() - started) / 1000);
  if (r.status !== 0) {
    console.error(`\n✖ ${name} failed after ${seconds}s`);
    process.exit(r.status ?? 1);
  }
  console.log(`✔ ${name} (${seconds}s)`);
};

console.log(`Changed files: ${changed.size}`);
step('pnpm check', 'pnpm', ['check']);
if (anyUi || global) step('type check', 'pnpm', ['--filter', '@studio/ui', 'typecheck']);

if (global) {
  console.log(
    '\n⚠ A shared file changed (styles, tokens, utils, the harness or dependencies). It can affect\n' +
      '  every component, so a partial browser run would prove little. Run `pnpm check:full`.',
  );
  process.exit(0);
}
if (!tags.size && !foundations) {
  console.log('\nNo component, docs page or Foundations page changed: no browser run needed.');
  process.exit(0);
}

step('build Storybook', 'pnpm', ['build:ui']);
if (tags.size) {
  const only = [...tags, 'docs'].join(',');
  step(`components:check --only=${only}`, 'node', [
    'scripts/storybook/components-check.mjs',
    `--only=${only}`,
  ]);
}
if (foundations) step('storybook:check (Foundations pages)', 'pnpm', ['storybook:check']);
console.log('\nQuick check passed. Run `pnpm check:full` before a push to main.');
