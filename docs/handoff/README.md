# Claude Code brief: session 1, Storybook and Foundations

Read `CLAUDE.md` first. It holds the rules. This brief adds the context and the plan for the first session.

## Where things stand
- **Figma is complete and published:** Foundations → Components. The three files and their keys are in `CLAUDE.md`. Every component's description is its spec.
- **This repo is scaffolded, not initialised.** The pnpm workspace, the folders, the READMEs and the Pages workflow (manual trigger) exist. No packages are installed and Storybook isn't set up yet.
- **The decisions so far are in `docs/decisions.md`** (001–021). Read them before choosing anything they already cover.

## Goal for this session
Storybook running locally and live on GitHub Pages at `/design-system/`, showing the Foundations: colour, typography, spacing, radius, shadows, motion and icons. All of it comes from tokens generated from Figma. **No components yet.** They start next session, with Divider.

## Plan
Work through it in this order. Show me a plan before step 1 and stop after each step, so I can check it.

1. **Workspace**
   - `packageManager` with an exact pnpm version.
   - Root ESLint (flat config) and Prettier.
   - A lint rule that blocks Tailwind arbitrary values (`p-[13px]`, `bg-[#fff]`), numeric durations (`duration-150`), custom curves (`ease-[…]`) and inline styles.
2. **`packages/ui`**
   - Vite + React + TypeScript in library mode.
   - The Storybook initialiser (React + Vite).
   - `@tailwindcss/vite`, `react-aria-components` and `lucide-react`.
   - Storybook add-ons: a11y, themes (Light/Dark through `data-theme`), and viewports at the Layout breakpoints.
   - The base path `/design-system/` for the Pages build, with asset paths kept relative.
3. **Token export**
   - Through the Figma MCP (`use_figma`, read-only), export the Foundations file to `docs/handoff/tokens/` as JSON:
     - variables: name, type, code syntax, scopes, and values per mode, with aliases kept as references
     - text styles
     - effect styles
   - The REST Variables API needs an Enterprise plan, so the MCP export is how tokens get refreshed. Write down the refresh steps in this README.
4. **Token build**
   - A script (`pnpm tokens`) turns that JSON into `packages/ui/src/tokens/primitive.css`, `semantic.css` and `layout.css`. The Layout modes become media queries at the Breakpoint tokens.
   - CSS names come from each variable's WEB code syntax.
   - Semantic values point to Primitive variables (`var(--…)`) instead of copying hex values.
5. **Theme**
   - `src/styles/theme.css`: reset every Tailwind namespace (including `--ease-*` and `--animate-*`), then map only Studio DS tokens.
   - Colour utilities are clean (`bg-neutral-base`, not `bg-bg-neutral-base`).
   - A `dark` custom variant on `[data-theme="dark"]`.
   - Text and effect styles become utilities.
   - Add `focus.css` and `touch-target.css` (see `CLAUDE.md`), and the reduced-motion media query from the Motion page.
6. **Foundations stories**
   - Pages for colour, typography, spacing, radius, shadows, motion and icons.
   - Render them from the token files, so they can never disagree with the build.
7. **Ship**
   - Run the "Deploy to GitHub Pages" workflow. Once it succeeds, turn on its push trigger.

## Things to check and ask me about (don't decide alone)
- **Fonts:** Aileron (sans) and Source Code Pro (mono). How to self-host them (package or files) and their licences.
- **Code syntax gaps:**
  - Sizing and Spacing use `calc(var(--spacing) * N)`, so they need a `--spacing` base. Check whether a variable defines it.
  - Border width uses raw `1px`.
  - Flag any value that has no token. Don't invent one.
- **Motion:** durations are numbers in Figma (milliseconds). The build should add the `ms` unit.
- **Anything that changes a Figma value:** I make the change in Figma first, then we regenerate.

## Working agreement
- British English in docs, comments and UI copy.
- Ask me before any decision that isn't covered by `CLAUDE.md`, `docs/decisions.md` or Figma. Record significant choices as new entries in `docs/decisions.md`.
- Read Figma freely; never write to it unless I ask.
- Small, focused commits on `main` with clear messages, and push after each step that works.
- Check your work: `pnpm build:ui` passes, lint is clean, and the Storybook pages match the Figma Foundations pages side by side (use `get_screenshot`).

## Done when
- `pnpm dev:ui` opens Storybook with the Foundations pages, in Light and Dark.
- `pnpm build:ui` and lint pass, and no Tailwind default class exists in the build.
- Storybook is live at `edupgferreira.github.io/studio-ds/design-system/`, and the push trigger is on.
- `docs/decisions.md` records the choices made, and this README explains how to refresh tokens.

---

# Step 3 result: the token export

The Foundations file is exported to `docs/handoff/tokens/` (read-only, through the Figma MCP):

| File | Holds |
|---|---|
| `variables.json` | 348 variables in three collections. Primitive (223, one mode `Global`), Semantic (111, `Light` and `Dark`), Layout (14, `base`, `md`, `lg`). Each has its name, type, WEB code syntax, scopes, description and a value per mode. Aliases are kept as `{ "alias": "Color/Violet/500" }`. |
| `text-styles.json` | 34 text styles, with the variable bound to each property. |
| `effect-styles.json` | 16 effect styles (10 shadows, 6 blurs), with the variable bound to each colour and radius. |

Numbers are rounded to four decimals, because Figma stores 32-bit floats (`-1.92` comes back as `-1.9199999570846558`). Nothing here is edited by hand.

## Refreshing the tokens

Do this whenever a value, name or description changes in Foundations. Figma changes first, then this.

1. Ask Claude Code to run the export, or do it yourself. In the Figma MCP, run `docs/handoff/tokens/figma-export.js` with `use_figma` on the Foundations file (`wnZw8bbbrDSmkwSTbDGtl9`). It only reads. Run it once per file below, setting `MODE`, `COLLECTION`, `OFFSET` and `LIMIT` at the top, and keep each call to about 15 KB so the result isn't truncated:

   | `MODE` | `COLLECTION`, `OFFSET`, `LIMIT` | Save `data` as |
   |---|---|---|
   | `variables` | `Primitive`, 0, 75 then 75, 75 then 150, 75 then 225, 75 | `primitive.ndjson` (join the four chunks; the last has 12 records) |
   | `variables` | `Semantic`, 0, 56 then 56, 56 | `semantic.ndjson` (join the two chunks) |
   | `variables` | `Layout`, 0, 75 | `layout.ndjson` |
   | `textStyles` | none | `textstyles.ndjson` |
   | `effectStyles` | none | `effects.ndjson` |

   If a collection has grown, add chunks. Each record is one line of JSON.

   Figma shows Layout with lg first (its default mode for previews, decision 084). The export always writes Layout values in the order base, md, lg, by mode name, so `layout.ndjson` reads base first: margin 16, 32, 32 and field-md font-size 16, 14, 14. Check that before you ingest.

2. Check each saved chunk against the `bytes` and `sum` that Figma returned:

   ```bash
   node scripts/tokens/checksum.mjs primitive.1.ndjson
   ```

   If they differ, the copy has a typo. Fix it before going on.

3. Turn the raw files into JSON:

   ```bash
   pnpm tokens:ingest <folder with the five .ndjson files>
   ```

4. Check the result:

   ```bash
   pnpm tokens:check
   ```

   The tests check the counts, that every alias resolves, that every text and effect style equals the variables bound to it, and that the fonts exist. If a count or group size changed on purpose, update the expected numbers in `scripts/tokens/tokens.test.mjs` in the same commit.

5. Regenerate the CSS (`pnpm tokens`, from step 4 of this brief) and commit the JSON and CSS together.

## Token gaps

Found while exporting. Two were fixed in Figma (decision 025); the rest need your input.

1. **Fixed: `--spacing`.** The 30 Spacing and Sizing variables use `calc(var(--spacing) * N)`. A new hidden Primitive variable, `Spacing/space-unit` (4, code syntax `var(--spacing)`, no scopes), now defines it.
2. **Fixed: border width.** `border-width-1`, `-2` and `-4` now have the code syntax `var(--border-width-1)`, `-2` and `-4`. Tailwind has no border-width theme namespace, so the theme step defines `border`, `border-2` and `border-4` as custom utilities on these variables.
3. **Open: a third font, Familjen Grotesk.** `font-family-display` is Familjen Grotesk, SemiBold only, used by the three `display/*` text styles (32px and up from md, 28px and up on phones). The repo has Aileron and Source Code Pro. The Familjen Grotesk files are to be added in `packages/ui/src/fonts/familjen-grotesk/`; `pnpm tokens:check` reports it as a `todo` until they are.
4. **Fonts the styles actually use.** Aileron Light, Regular, SemiBold and Bold (no italics). Source Code Pro Regular. Familjen Grotesk SemiBold. The other files in `packages/ui/src/fonts` aren't needed and won't be loaded.
5. **Motion values are plain numbers.** Durations are `100` to `400` and the tooltip delay is `700`, with no unit. The build adds `ms`, as the brief says. Easing values are full `cubic-bezier(…)` strings.
6. **Duration, Easing and Delay have no scopes.** They are hidden from the pickers on purpose (decision 021), so nothing to do.

---

# Step 4 result: the token CSS

`pnpm tokens` turns `docs/handoff/tokens/variables.json` into three files in `packages/ui/src/tokens/`:

| File | Holds |
|---|---|
| `primitive.css` | The raw scales on `:root`: font families, weights, sizes, line heights, tracking, colours, `--spacing`, radius, border width, breakpoints, containers, blur and motion. |
| `semantic.css` | Light values on `:root` and Dark values on `[data-theme="dark"]`, all pointing at Primitives. |
| `layout.css` | The base values on `:root`, then md and lg overrides in media queries at the Breakpoint tokens. |

Regenerate whenever the export changes (see "Refreshing the tokens" above), then run `pnpm check` and `pnpm tokens:browser`.

- **Units:** rem for type, spacing and containers; px for radius, border width, breakpoints and blur; ms for motion. They are set in one table in `scripts/tokens/build.mjs` (decision 026).
- **Spacing and Sizing** have no CSS variable per step. `--spacing` (0.25rem) is the only one, and Tailwind's `p-4` is `calc(var(--spacing) * 4)`.
- **Border width:** Tailwind has no theme namespace for it, so step 5 defines `border`, `border-2` and `border-4` as custom utilities on `--border-width-1`, `-2` and `-4`.
- **Checks:** `pnpm tokens:check` parses the CSS, confirms every reference resolves, every variable is written once, the units are right, and that the files match a fresh build, so nothing is edited by hand. `pnpm tokens:browser` (needs Playwright) applies every token in Chromium and compares the computed values with the export.

---

# Step 5 result: theme, shared styles and lint

`packages/ui/src/styles/` now holds the Tailwind theme, the fonts, the base styles, the focus ring, the touch target and the reduced-motion rule. `pnpm tokens` also writes `styles/theme.generated.css` (every token mapping, the text and effect utilities), `tokens/effects.css` and the Storybook viewports. The class names and the rules behind them are in `packages/ui/src/styles/README.md` and decision 027.

- **Checks:** `pnpm check` (ESLint, Stylelint, Prettier, 100 token, theme and lint-rule tests) and `pnpm tokens:browser` (the generated CSS and the compiled stylesheet, computed in Chromium at 390, 768 and 1024px, Light and Dark).
- **Figma kept in step:** the `Spacing/space-unit` description now says how the theme uses it (decision 027).

## Settled in step 5b (decision 028)

- **The focus ring's gap:** Figma now shows the halo's tint in the gap, like the code. 109 FocusRing instances were updated.
- **The Motion page snippet:** it shows the real theme files.
- **Paragraph spacing:** removed from the text style.

## To settle

1. **z-index and opacity tokens: done** (decision 033). `opacity-0`, `opacity-100`, `z-base`, `z-sticky`, `z-overlay`, `z-popover` and `z-tooltip` exist, and the lint rule blocks every other `opacity-N` and `z-N`.

---

# Step 6 result: the Foundations pages

Storybook has a page for each Foundation, in `packages/ui/src/foundations/`: **Colour** (primitives, and the semantic tokens with their Light and Dark values), **Typography** (overview and specs), **Spacing** (spacing, sizing, layout grid, breakpoints, containers), **Radius and border**, **Effects** (shadows and blur), **Motion** (with a live demo) and **Icons** (119 Lucide icons, Pix, LinkedIn and Instagram, with a search). They are drawn from the exported tokens, so a refresh of the export updates them.

- **Check them:** `pnpm build:ui && pnpm storybook:check` (needs Playwright). It opens every page in Light and Dark and checks the console, the counts, the drawn colours, type and shadows against the export, and axe.
- **Refreshing the icons:** run `docs/handoff/tokens/figma-export-icons.js` with `use_figma` on the Icons & Media file (`USzxlnwDtPdVNDUKOAE3YL`), save the list as `docs/handoff/tokens/icons.json` and the custom icons as `docs/handoff/icons/pix.svg`, `linkedin.svg` and `instagram.svg` (check them with `scripts/tokens/checksum.mjs`), update `Pix.tsx`, `Linkedin.tsx` or `Instagram.tsx` if their paths changed, then run `pnpm tokens`. `pnpm tokens:check` fails if a Lucide name doesn't exist or a custom icon's paths differ.
- **Docs-only pieces** (`ui.tsx`, the pages, `foundations.css`) are not exported from `@studio/ui`.

## Still to do in session 1

Nothing. Session 1 is complete (see below).

# Step 7 result: shipped

Storybook is live at `https://edupgferreira.github.io/studio-ds/design-system/`. The "Deploy to GitHub Pages" workflow ran and succeeded, and its push trigger is on, so every push to `main` redeploys. The root redirects to `/design-system/` until the portfolio exists.

# Session 2: components

Order (decision 031), each with its docs page, all states and tests, and a push after each step. Stop after each step for the owner to check.

1. Divider, Spinner and Button.
2. IconButton and CloseButton.
3. Logo and NavBarItem.
4. Tag.
5. MenuItem, MenuSectionHeader, MenuMessage and Menu (without MenuItem's `checkbox` and `radio` modes).
6. BottomSheet, Dialog and Tooltip, then NavBar.
7. Input, Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, SegmentedControlItem, SegmentedControl, Select and Autocomplete, then MenuItem's `checkbox` and `radio` modes.

**Done:** step 1 (Divider, Spinner, Button), step 2 (IconButton, CloseButton), step 3 (Logo, NavBarItem), step 4 (Tag) and step 5 (Menu family) and the Tooltip, Dialog, BottomSheet, NavBarMenu and NavBar from step 6, and ThemeButton, and Input, Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, SegmentedControlItem, SegmentedControl, Select and Autocomplete from step 7 (MenuItem's `checkbox` and `radio` modes are still to do). Check it with `pnpm build:ui && pnpm components:check` (needs Playwright), and see decision 032 for how components are written.

Before each component, read its Figma description (`GxqI3smoGzUIyWJlTQgHaH`). Stories, docs and tests follow `CLAUDE.md`. Ask before any decision it doesn't cover.

