# Component library: readiness review

A review of `@studio/ui` and its Storybook before the portfolio starts. It records what the checks cover, what was found and what is left.

## Verdict

The library is ready for the portfolio. Every component in the Figma Components file exists in code, with a docs page and stories, and is built on React Aria. All the checks pass, in Light and Dark, and the tokens are strict. The items below are small and none blocks the portfolio.

## What is checked, and where

| Area | Check | Covers |
|---|---|---|
| Lint, format | `pnpm check` | ESLint (including the no-arbitrary-values rule), Stylelint (only `var(--…)` tokens in CSS), Prettier, and the 119 token, theme and lint-rule tests. |
| Types | `tsc --noEmit` in `packages/ui` | Props, stories and the story argTypes. |
| Tokens in the browser | `pnpm tokens:browser` | The generated CSS and the compiled stylesheet at 390, 768 and 1024px, Light and Dark, and reduced motion. |
| Foundations | `pnpm storybook:check` | The Foundations pages in a real browser, with axe. |
| Components | `pnpm components:check` | Every component story, in Light and Dark: no console errors and no axe violations. Every story at 390px: no sideways scroll. Geometry, colour and typography against the Figma values for every component and state. Keyboard (Tab, arrows, Enter, Esc, Backspace, Delete). Required and optional forms (decision 058). Controls (no JSON editors, the icon lists, no stray "propertyName" rows). Source scans (no Tag without `onRemove`, no `on-solid` text on `bg-neutral-strong`). |

## What the review changed

- A check that no component story scrolls sideways at 390px.
- A check that no docs props table has "propertyName" rows (there are none).
- Icon controls now offer a short list per component, all in the Figma Icons & Media library (the lists are tested).
- Multi-select options are checkbox MenuItems (decision 063).

## Open items

1. **Icons used in code that are missing from the Figma Icons library (by that name).** `trash-2`, `list`, `layout-grid` and `monitor` are not in Figma. `circle-alert` is there under the newer name `circle-exclamation-point` (the same glyph); Input and Autocomplete draw it as the error StatusIcon. Add the four, and decide whether code should follow Figma's name. Only stories use `Trash2`, `Monitor` and `CircleAlert` outside Input and Autocomplete.
2. **BottomSheet's menu variant has no gap between its MenuItems** (decision 061, "Not yet"). Menu, Select and Autocomplete have `space-1`.
3. **The Spinner keeps turning under `prefers-reduced-motion`** (see `motion.css`). A turning loader is the only signal that something is loading, so this is deliberate, but the CLAUDE.md line says it respects the setting. Decide which wording is right.
4. **A 1px difference in field content inset** (Figma 13px, code 12px) was left alone and still needs an answer.
5. **`useFieldRules` warnings** (both `isRequired` and `optional`, or `isRequired` with no `errorMessage`) only show in development, so they can only be checked under `storybook dev`.
6. **Figma descriptions contain HTML-escaped entities** that the local token export has unescaped. The hash comparison tolerates it, but it is worth fixing at the source.

## Before the portfolio starts

- `apps/portfolio` only has a README and a `package.json` whose scripts print "Initialise the Vite app first". Creating it needs the Figma design for the portfolio, as CLAUDE.md says.
- The app imports `@studio/ui` from source (`exports` points at `src/index.ts`), and `@studio/ui/styles.css` for the tokens. Tailwind must scan the library's sources: add `@source "../../packages/ui/src"` to the app's stylesheet, so the component classes are generated.
- The Pages workflow already builds and publishes the portfolio once `apps/portfolio/index.html` exists.
- `pnpm --filter @studio/ui build` bundles cleanly (68 modules, 69 kB).
