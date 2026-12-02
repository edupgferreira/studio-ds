// Root ESLint config (flat). Shared by every workspace package.
//
// Besides the usual TypeScript rules, it enforces the strict-token rule from
// CLAUDE.md: only Studio DS tokens exist, so these are errors in code:
//   - Tailwind arbitrary values            p-[13px], bg-[#fff], ease-[…], [&>svg]:size-4
//   - numeric durations and delays         duration-150, delay-300
//   - inline styles                        <div style={…} />
// Hand-written CSS is checked separately (see docs/decisions.md).
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

// A Tailwind class starts a string or follows whitespace, a colon (variant) or "!" (important).
const START = '(^|[\\s:!])';

const tokenRules = [
  {
    // p-[13px], bg-[#fff], ease-[cubic-bezier(…)], -mt-[3px], md:w-[calc(…)]
    selector: `Literal[value=/${START}-?[a-z][a-z0-9-]*-\\[/]`,
    message:
      'Arbitrary Tailwind values are not allowed. Use a Studio DS token, or flag the missing token so it can be added in Figma first.',
  },
  {
    selector: `TemplateElement[value.raw=/${START}-?[a-z][a-z0-9-]*-\\[/]`,
    message:
      'Arbitrary Tailwind values are not allowed. Use a Studio DS token, or flag the missing token so it can be added in Figma first.',
  },
  {
    // [mask-type:luminance] (arbitrary property) and [&>svg]:size-4 (arbitrary variant)
    selector: `Literal[value=/${START}\\[(&|[a-z-]+:)/]`,
    message:
      'Arbitrary Tailwind properties and variants are not allowed. Use a Studio DS token or a component class.',
  },
  {
    selector: `TemplateElement[value.raw=/${START}\\[(&|[a-z-]+:)/]`,
    message:
      'Arbitrary Tailwind properties and variants are not allowed. Use a Studio DS token or a component class.',
  },
  {
    // duration-150, delay-300 (duration-fast and delay-tooltip are fine)
    selector: `Literal[value=/${START}(duration|delay)-[0-9]/]`,
    message:
      'Numeric durations and delays are not allowed. Use duration-fast | moderate | slow | slower or delay-tooltip.',
  },
  {
    selector: `TemplateElement[value.raw=/${START}(duration|delay)-[0-9]/]`,
    message:
      'Numeric durations and delays are not allowed. Use duration-fast | moderate | slow | slower or delay-tooltip.',
  },
  {
    selector: "JSXAttribute[name.name='style']",
    message:
      'Inline styles are not allowed. Use Studio DS token classes, or a CSS rule that uses var(--…) tokens.',
  },
];

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/storybook-static/**',
      '**/coverage/**',
      'site/**',
      // Generated from Figma by `pnpm tokens`. Never edited by hand.
      'packages/ui/src/tokens/**',
      'packages/ui/src/fonts/**',
      'docs/handoff/tokens/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'no-restricted-syntax': ['error', ...tokenRules],
    },
  },
  prettier,
);
