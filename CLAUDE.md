# Studio DS – instructions for Claude Code

This repo turns the Studio Design System (Figma) into a React component library with Storybook, and hosts the owner's portfolio built from it. Write docs, comments and UI copy in **British English**.

## Name and icons
- The studio's public name is **Edu Ferreira Studio**, with no apostrophe. Beside the Logo on two lines: “Edu Ferreira Studio” / “Design system”. On one line: “Edu Ferreira Studio · Design system”.
- “By Eduardo Ferreira, Product Designer” is the owner, not the studio, so it stays. “Studio Design System” stays as the Introduction's title. “Studio DS” stays as the short name in code, comments, this file and the Figma file names, as do “Studio Components” and “Studio Foundations”.
- The favicon and app icons in `packages/ui/src/brand` come from `pnpm icons` (decision 091). Never edit them by hand.

## Source of truth: Figma
Use the Figma MCP server to read designs, variables and component descriptions. Don't guess values.

| File | Key | Holds |
|---|---|---|
| Studio DS – Foundations | `wnZw8bbbrDSmkwSTbDGtl9` | Variables (Primitive, Semantic, Layout), text and effect styles, Docs kit |
| Studio DS – Icons & Media | `USzxlnwDtPdVNDUKOAE3YL` | Icon library (Lucide names), illustrations |
| Studio DS – Components | `GxqI3smoGzUIyWJlTQgHaH` | Button, IconButton, CloseButton, Input, Select, Autocomplete, Menu, Tag, Divider, Checkbox, Radio, Switch, SegmentedControl, Dialog, BottomSheet, Tooltip, NavBar and their subcomponents, Avatar |

Every component's Figma **description** is its spec: props, tokens, states, accessibility and code notes. Read it before building the component.

## Stack and structure
- pnpm workspaces. `packages/ui` (`@studio/ui`) and `apps/portfolio` (`@studio/portfolio`).
- React + TypeScript + Vite. Storybook lives in `packages/ui`.
- Tailwind CSS v4 (CSS-first `@theme`). React Aria Components for every interactive pattern.
- `lucide-react` for icons. Custom icons (Pix) go in `packages/ui/src/icons` as SVG components with the same `size`/`color` props.

## Tokens: strict, no defaults
**Only Studio DS tokens exist, and only Studio DS tokens are used.** None of Tailwind's default colours, spacing, sizes, radii, fonts, shadows or breakpoints may exist in the build. Every value in components, styles, stories and the portfolio comes from a Studio DS token.

- Tokens are generated from the Figma variables into `packages/ui/src/tokens/`. **Never edit them by hand.** Regenerate them instead.
- Use the CSS variable names already set as the variables' code syntax in Figma (e.g. `--color-bg-neutral-selected`, `--field-md-size`).
- **Tailwind's default theme is removed.** Reset every namespace in `@theme` (`--color-*: initial;`, `--spacing-*`, `--radius-*`, `--text-*`, `--font-*`, `--leading-*`, `--tracking-*`, `--shadow-*`, `--breakpoint-*` …), then define only Studio DS tokens. If a token doesn't exist, the class must not exist.
- **No arbitrary values** (`p-[13px]`, `bg-[#fff]`). Enforce this with a lint rule.
- **The same rule applies outside Tailwind:**
  - Hand-written CSS (focus ring, touch target, base styles) uses only `var(--…)` tokens, never raw px, hex or rem values.
  - Inline styles are not allowed.
  - The only exceptions are the values the Figma docs already allow, such as the FocusRing offset radius (radius + 2px).
- **Missing tokens:** if a design needs a value that has no token, stop and flag it so the token can be added in Figma first. Never invent a value in code.
- **Spacing:** `space-N` = N × 4px, which matches Tailwind's spacing step (`p-4` = 16px = `space-4`).
- **Colour utilities:** map the semantic names cleanly, so you get `bg-neutral-base`, `text-neutral-subtle` and `border-neutral-strong`, not `bg-bg-…`.
- **Class names:** every token class, and what the lint rules block, is listed in `packages/ui/src/styles/README.md` (decision 027). `pnpm tokens` generates the theme from the Figma export.
- **Modes:**
  - Semantic Light/Dark: a `[data-theme="dark"]` attribute, with a Tailwind custom variant for it.
  - Layout base/md/lg: media queries using the Breakpoint tokens (md = 768px).
- **Motion:** durations (`duration-fast` 100 → `duration-slower` 400ms), easing (`ease-standard`, `ease-enter`, `ease-exit`, and `ease-expressive` for rare portfolio moments only, never in components) and `delay-tooltip` (700ms) come from the Primitive Motion variables. `duration-ambient` (4800ms, one glide) and `delay-ambient` (3000ms, the shortest rest before the next) are the exception to the 400ms ceiling and to “nothing moves on its own”: they are for one decorative background per page and never for components (decision 088). Hover and press colours fade with `hover-fade` (not `transition-colors`, which also fades the focus ring); MenuItem, focus and errors are instant (decision 090). Reset `--ease-*` and `--animate-*` in `@theme`; no numeric durations (`duration-150`) or custom curves (`ease-[…]`). Under `prefers-reduced-motion: reduce`, every duration collapses to `duration-fast` and movement goes behind `motion-safe:`. Full rules: the Motion page in Foundations.
- **Opacity and z-index:** opacity has two tokens, `opacity-0` and `opacity-100` (hidden but keeping its space, and the ends of a fade). Translucency comes from colour tokens, never opacity. Z-index is code only: `z-base` 0, `z-sticky` 100 (NavBar), `z-overlay` 200 (ModalOverlay with Dialog or BottomSheet, and NavBarMenu), `z-popover` 300 (Menu, Select and Autocomplete lists, above overlays), `z-tooltip` 400. No other opacity or z-index values.
- **Blur and translucency:** frosted surfaces pair a `bg-blur*` colour with a `blur-*` utility (`blur-bar`, `blur-raised`, `blur-floating`, `blur-scrim`), a backdrop blur at half the Figma radius (`--blur-xs` 2px … `--blur-lg` 20px). ModalOverlay is `bg-scrim` plus `blur-scrim`; the NavBar is `blur-bar` with `bg-blur-subtlest` (8%) at rest, and `bg-blur-strong` (88%), fading at `duration-moderate`, once the page scrolls or its menu is open (decisions 087 and 092). In Dark, frosted fills use the page grey (`--color-alpha-neutral-dark-*`), never black. Under `prefers-reduced-transparency: reduce`, every backdrop blur turns off and `bg-blur` and `bg-blur-strong` become `Surface/Base`; the scrim keeps its dim, and Blur Subtle, Blur Subtlest and Blur On Solid keep their fill. Never animate a blur radius (decision 065).
- **Text styles and effect styles:** utilities or component classes built from the same tokens (e.g. `field/md-regular` = 16/24 on base, 14/20 from md).

## Components
- **Names:** PascalCase, as in Figma (`Button`, `IconButton`, `CloseButton`, `Input`, `Select`, `Autocomplete`, `Menu`, `MenuItem`, `MenuSectionHeader`, `MenuMessage`, `Tag`, `Divider`, `Logo`, `Avatar`, `Spinner`, `Checkbox`, `CheckboxGroup`, `Radio`, `RadioGroup`, `Switch`, `SegmentedControl`, `SegmentedControlItem`, `Dialog`, `BottomSheet`, `Tooltip`, `NavBarItem`, `NavBarMenu`, `NavBar`).
- **Props:**
  - Match the Figma property names exactly: lowercase camelCase, lowercase values (`size="md"`, `variant="subtle"`, `validation="error"`, `isMulti`, `clearable`, `iconBefore`).
  - Figma text properties drop the ✏️ (`✏️ label` → `label`).
  - Design-only properties (`filled`, `state`) aren't props. They come from real data and CSS states.
- **States:**
  - hover, focus and pressed come from CSS (React Aria data attributes such as `data-hovered`, `data-focus-visible`, `data-pressed`).
  - disabled, invalid and loading come from props.
- **FocusRing** is not a component in code. It's a shared `:focus-visible` style:
  - A 1px `Border/Highlight/Focus` line plus a 4px `Border/Highlight/Focus Halo`.
  - On outlined, transparent and subtle-filled controls (including an empty Checkbox or Radio and a Switch that's off): on the edge.
  - On strong fills (primary, danger, highlight, selected IconButton, a filled Checkbox or Radio, a Switch that's on) and fields or controls in error: 2px outside (`border-width-2`), radius + 2px, with the halo's 12% tint in the gap (Figma's HaloGap).
  - In code the outline draws radius + offset by itself, so no radius value is written. In Figma the offset ring's radii (6, 10, 14, 18px) are the only raw values; the HaloGap uses the control's radius token.
  - It follows the control's radius. On Checkbox, Radio and Switch it wraps the box, circle or track, not the label.
- **TouchTarget** is not a component either. It's a centred `::before` hit area that brings md (40px) controls to 48px without changing layout.
- **Fields:** md text uses `field/md-regular` (16px on phones, so iOS Safari never zooms). Never block zoom in the viewport tag.
- **Input types:** `type` is code only (text, email, tel, url, password, search): it sets the keyboard, autofill and browser checks, not the look, so Figma has no type variant. In Storybook it's a select control with those six options. Pair it with `autoComplete`. Search is an Input with `iconBefore` (search) and `clearable`. Password uses `revealable`: a show/hide IconButton (sm, tertiary, circle, eye / eye-off) at the end of the field.
- **Required and optional (forms):** required fields aren't marked; `optional` adds "(optional)" after the label. `isRequired` adds `aria-required` and the empty-field error on submit (React Aria form validation); never set both. No error before a submit fails (not on load, first focus or tabbing past); then `validation="error"` with a description that says what to do ("Enter your email address"), cleared as soon as the value is valid. Fields outside a form (search, filters) are neither. Applies to Input, Select, Autocomplete, CheckboxGroup and RadioGroup.
- **Links:** `link/*` text styles (semibold by default, bold for emphasis), underlined, colour `Text/Info/Default`, hover `Text/Info/Hover`.
- **Spinner:** in Figma it's the `loader-circle` icon (Button and Select loading). In code, one small `Spinner` component wraps lucide's `LoaderCircle`, spins it (it keeps turning under `prefers-reduced-motion`, decision 066), and is `aria-hidden` while the parent carries `aria-busy`. Its colour is `Icon/Highlight/Default` on neutral surfaces (Select, subtle, secondary and tertiary buttons, unselected IconButtons) and follows the label colour (`currentColor`) on strong fills (primary, danger, highlight, selected IconButton).
- **Slots:** Figma slot properties become React props with the same name. Dialog and BottomSheet take `children` (the body) and `actions` (the Buttons): `<Dialog title actions={…}>{children}</Dialog>`. `showActions` stays design only.
- **ModalOverlay** is a Figma subcomponent for the scrim (`Surface/Scrim` with `blur/light/scrim`). In code it's React Aria's `ModalOverlay`, styled once (fixed, inset 0, `bg-scrim`, `blur-scrim`) and rendered by Dialog and BottomSheet, not exported on its own.
- **Menu and MenuItem** share one look but two React Aria patterns: in a Select, `ListBox` with `ListBoxItem`s; for actions, `MenuTrigger` with `Menu` and `MenuItem`s. Menu takes MenuItems in a `children` slot. MenuItem `selection` maps to the Menu's `selectionMode` (none: actions, check: single in a Select, radio: single, checkbox: multiple) and `selected` to `selectedKeys`. A selected check item shows the Highlight fill and a semibold label; `showCheck` (default false) adds the trailing check. A dropdown is a trigger plus a Menu, not a separate component. Empty and loading lists show a MenuMessage (React Aria `renderEmptyState`; `ListBoxLoadMoreItem` for loading more), never a disabled item.
- **Search and suggestions:** Select picks from a fixed list (its typing state filters it). Autocomplete is a text field whose suggestions only help (React Aria `Autocomplete` with a `SearchField` and a Menu or ListBox). A plain search box is an Input with `iconBefore` (search) and `clearable` (React Aria `SearchField`).
- **NavBar menu:** below lg (phones and tablets) the menu button opens `NavBarMenu`, a full-page menu below the bar (not a BottomSheet): React Aria `Modal` + `Dialog` around `<nav aria-label="Main">`, named by its visible "Menu" MenuSectionHeader (`aria-labelledby`, no separate `aria-label`), in the overlay layer with the bar above it, no scrim. Everything stacks from the top: the main action sits `space-7` under the language link, not at the bottom of the screen (decision 095), and the whole menu scrolls when it is too tall. The menu button toggles `aria-expanded` and its label ("Open menu" / "Close menu") and its icon turns into x while open (decisions 075 and 099: `duration-moderate` per step) (Figma's design-only `menuOpen`). Opened with a tap or click, focus goes to the menu itself; opened with the keyboard, to the selected link or the first one; it stays inside. Esc, the close button, choosing a link and, on touch, a swipe down from the top of the menu close it (decision 100: the menu follows the finger, moved by the Web Animations API, never an inline style); the page behind is inert and doesn't scroll; it closes at lg. It fades in at `duration-moderate` `ease-enter` and out at `duration-fast` `ease-exit`, sliding up from below and back down with it (`motion-safe:` only, decision 049); BottomSheet does the same.
- **NavBar selected link:** nothing is selected at the top of a page. On a one-page site the selected link is the section in view (`useCurrentSection`, with a scroll margin of the bar’s height on each section); it has `aria-current="location"`, and a link to a page `"page"` (decision 098).
- **Avatar:** always a circle, for people only; brands keep the Logo's rounded square. It shows the photo, then the initials, then the `user` icon. Set `decorative` when the name is written next to it.
- **Page margin:** page content and the NavBar both use the Layout `margin` token (16 / 32 / 32) for their side padding, so the logo lines up with the content at every breakpoint.
- **Tooltip:** React Aria `TooltipTrigger` + `Tooltip`, no arrow, offset 8px (`space-2`), max width `container-xs`, centred text clamped to two lines. Never the only place for essential information.
- **Borders that must not change size** (Disclosure lines and boxes): Figma draws them inside and outside the layout, so code uses an inset box-shadow built from the border width and colour tokens, not `border`.
- **Icons:** Sizing tokens for `size` (16, 20, 24…). Keep `strokeWidth` at 2. Decorative icons get `aria-hidden="true"`. Icon-only buttons need an `aria-label`.

## Storybook
- One story file per component, with `args` and controls that mirror the Figma properties.
- Docs pages use the Figma description: purpose, props table, accessibility and code notes.
- **Add-ons:** accessibility, a theme switcher (Light/Dark via `data-theme`), and viewports at the Layout breakpoints.
- Foundations pages: colour, typography, spacing, radius and shadows, rendered from the token files. They are in `packages/ui/src/foundations/`, and `pnpm build:ui && pnpm storybook:check` tests them in a real browser (Light and Dark, with axe).
- Components: `pnpm build:ui && pnpm components:check` does the same for every component story, against the Figma values (decision 032).
- Storybook is built to `/design-system/` on the Pages site, so set its base path accordingly.

## Kick-off (first session)
1. **Workspace:** add a `packageManager` field (exact pnpm version) and a root `eslint`/`prettier` setup.
2. **`packages/ui`:** initialise Vite + React + TypeScript as a library, then run the Storybook initialiser. Add Tailwind v4 (`@tailwindcss/vite`), `react-aria-components` and `lucide-react`.
3. **Tokens:** generate `src/tokens/*.css` from the Figma variables (Primitive, Semantic Light/Dark, Layout base/md/lg). Build `src/styles/theme.css` with the defaults reset.
4. **Foundations stories** first (colour, typography, spacing, radius, shadows, icons).
5. **Ship Storybook early:**
   - Done: the "Deploy to GitHub Pages" workflow runs on every push to `main`.
   - Storybook goes live at `/design-system/`. The root redirects there until the portfolio exists.
   - Keep Storybook's asset paths relative, so it works both on `edupgferreira.github.io/studio-ds/design-system/` and on the custom domain later.
6. **Components**, in this order (decision 031), each with its docs page, all states and tests: Divider, Spinner, Button → IconButton, CloseButton → Logo, NavBarItem → Tag → MenuItem, MenuSectionHeader, MenuMessage, Menu → BottomSheet, Dialog, Tooltip, NavBarMenu, NavBar → Input, Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, SegmentedControlItem, SegmentedControl, Select, Autocomplete (then MenuItem's `checkbox` and `radio` modes).
7. **`apps/portfolio` (later, after its Figma design exists):** a static Vite + React app that imports `@studio/ui`. Its base path is `/`. The deploy workflow picks it up automatically once `apps/portfolio/index.html` exists.

## Checks: quick while working, full before a push
- **While working:** run `pnpm check:quick`. It looks at what changed since the last commit (`--base=origin/main` for the whole unpushed batch) and runs only what that can affect: lint, format, token tests and the type check, then the browser checks of just the changed components (and their dependants, and their docs pages). A change to something shared (styles, tokens, utils, the harness, dependencies) says so and asks for the full run. For one component by hand: `node scripts/storybook/components-check.mjs --only=Button,Menu` (after `pnpm build:ui`).
- **Commit in small steps, push in batches.** Commit locally as you go, but don't push each commit. Ask the owner when to push, or to wait for their revisions first.
- **Before a push to main:** run `pnpm check:full` once, over the whole batch. Everything must pass. This local run is the only gate: there is no separate CI check, and the Pages workflow only builds and deploys.
- **Don't change files while a full run is going**, and don't run other heavy jobs next to it: the run tests the built Storybook, so an edit makes it test the wrong thing and costs a restart.

## Quality bar
- Compare every component with Figma side by side: spacing, radius, colour, type and every state.
- Keyboard and screen-reader behaviour comes from React Aria. Test Tab, arrow keys, Enter, Esc and Backspace (Select tags).
- Contrast: text at 4.5:1, UI lines at 3:1, as set in the Foundations.
- Record significant choices in `docs/decisions.md`.
