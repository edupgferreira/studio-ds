// Root ESLint config (flat). Shared by every workspace package.
//
// Besides the usual TypeScript rules, it enforces the strict-token rule from
// CLAUDE.md: only Studio DS tokens exist, so these are errors in code:
//   - Tailwind arbitrary values            p-[13px], bg-[#fff], ease-[…], [&>svg]:size-4
//   - numeric durations and delays         duration-150, delay-300
//   - other opacity and z-index values     opacity-50, z-10, bg-neutral-base/50
//   - inline styles                        <div style={…} />
// Hand-written CSS is checked separately (see docs/decisions.md).
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

// A Tailwind class starts a string or follows whitespace, a colon (variant) or "!" (important).
const START = '(^|[\\s:!])';

// A rule for string literals and template strings that contain a matching Tailwind class.
const classRules = (regex, message) => [
  { selector: `Literal[value=/${regex}/]`, message },
  { selector: `TemplateElement[value.raw=/${regex}/]`, message },
];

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
      'Numeric durations and delays are not allowed. Use duration-fast | moderate | slow | slower | ambient, delay-tooltip or delay-ambient.',
  },
  {
    selector: `TemplateElement[value.raw=/${START}(duration|delay)-[0-9]/]`,
    message:
      'Numeric durations and delays are not allowed. Use duration-fast | moderate | slow | slower | ambient, delay-tooltip or delay-ambient.',
  },
  ...classRules(
    // opacity-50, opacity-5 (opacity-0 and opacity-100 are the two Opacity tokens)
    `${START}opacity-(?!(0|100)($|[\\s"'\`]))[0-9]`,
    'Only opacity-0 and opacity-100 exist (the Opacity tokens). See-through colours are colour tokens, never opacity.',
  ),
  ...classRules(
    // bg-neutral-base/50, text-neutral-default/20: an opacity modifier on a colour
    // (\x2f is a slash: esquery regex literals can't contain one)
    `${START}(bg|text|border|icon|divide|outline|ring|shadow|fill|stroke)-[a-z-]+\\x2f[0-9]`,
    'Colour opacity modifiers are not allowed. See-through colours are colour tokens (the Alpha primitives, Surface/Blur).',
  ),
  ...classRules(
    // z-10, z-0, -z-10 (z-base, z-sticky, z-overlay, z-popover and z-tooltip are the tokens)
    `${START}-?z-[0-9]`,
    'Only z-base, z-sticky, z-overlay, z-popover and z-tooltip exist (the Z-index tokens).',
  ),
  ...classRules(
    // Classes ending in -px (a raw 1px). Use border-1 for a line, or a spacing step.
    `${START}-?[a-z][a-z0-9-]*-px($|[\\s"'\`])`,
    'A class ending in -px is a raw 1px. Use a spacing step, or border-1 for a line.',
  ),
  ...classRules(
    // border-3, border-t-5, divide-x-8: widths that are not Border width tokens (1, 2, 4).
    `${START}(border|divide)(-[xytrblse])?-(3|[5-9]|[1-9][0-9]+)($|[\\s"'\`])`,
    'Border widths are border-1, border-2 and border-4 (the Border width tokens).',
  ),
  ...classRules(
    // ring-2, outline-2: raw widths. The focus ring has its own utilities.
    `${START}(ring|outline)(-inset)?-[0-9]`,
    'ring-N and outline-N use raw widths. For keyboard focus use focus-ring-edge or focus-ring-outside.',
  ),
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
      '**/*.generated.*',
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
  },
  {
    // The token rules are for the code that makes the UI. The scripts that test them, and the
    // config files, contain bad examples on purpose.
    files: ['packages/**/*.{js,mjs,cjs,ts,tsx,jsx}', 'apps/**/*.{js,mjs,cjs,ts,tsx,jsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...tokenRules],
    },
  },
  prettier,
);
