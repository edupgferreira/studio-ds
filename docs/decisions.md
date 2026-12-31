# Decisions

Short records of the choices behind this repo. Add new ones at the bottom.

## 001 · Monorepo with pnpm workspaces
- **Decision:** one repo, with the design system in `packages/ui` and the portfolio in `apps/portfolio`.
- **Why:**
  - The portfolio uses the components straight from the workspace, with no npm publishing or versioning.
  - A fix in one place reaches both Storybook and the site.
  - A single GitHub Pages deploy covers both.

## 002 · Tailwind CSS v4, defaults removed
- **Decision:** Tailwind with every default theme namespace reset, so only Studio DS tokens exist and are used. Arbitrary values are blocked by lint, and hand-written CSS uses token variables only.
- **Why:**
  - The Figma system already uses Tailwind's naming and rules: the 4px spacing step, `text-sm` / `leading-5`, `tracking-relaxed`, and md at 768px.
  - Resetting the defaults keeps the code strictly on-system.

## 003 · React Aria Components for behaviour
- **Decision:** React Aria Components for every interactive pattern (Select, ComboBox, ListBox, Menu, TagGroup, Dialog…). Downshift was the alternative.
- **Why:**
  - It's unstyled, so it fits the strict token set, and its states come through as data attributes.
  - It covers far more patterns than Downshift.
  - Its Select supports multiple selection with a TagGroup and an Autocomplete inside, which matches the Figma Select (isMulti, typing).

## 004 · GitHub Pages on a custom domain
- **Decision:** a static build deployed by GitHub Actions. The portfolio is at `/` and Storybook at `/design-system/`.
- **Why:**
  - It's free and lives next to the code.
  - Each repo gets one Pages site, so both apps ship in one artefact.

## 005 · Selection controls: Checkbox, Radio, Switch
- **Decision:** three components, each with a `variant` (default | highlight) and two sizes (sm 16px, md 20px; Switch tracks 28 × 16 and 36 × 20). Checkbox and Radio come with CheckboxGroup and RadioGroup. A Radio is always used in a group. Switch has no error state.
- **Why:**
  - default uses Background/Neutral/Strong, highlight uses Background/Highlight/Default. Highlight/Strong was ruled out because it drops below 3:1 against the dark surface.
  - `selected` matches IconButton. Checkbox adds `indeterminate` as a third value; in React it's the `indeterminate` prop (React Aria `isIndeterminate`).
  - The Switch knob sits centred in a Handle as big as the track's height, so the 2px inset needs no token of its own.
  - No TouchTarget: the whole row (control and label) is the hit area, and md rows are 24px tall, which meets WCAG 2.5.8.

## 006 · Lighter Selected fills
- **Decision:** `Background/Neutral/Selected` uses Neutral 100 in both modes (it was 200). `Background/Highlight/Selected` uses Violet 100 in Light and Violet 800 in Dark (it was 200 / 700). There's no Selected Hover token: a selected item keeps its fill on hover.
- **Why:**
  - At 200, selected nav items read as too heavy (about 1.5:1 on white). 100 sits at about 1.2:1, like most systems' selected nav fills.
  - Neutral Selected now equals Hover, so a selected item always carries a second cue: a semibold label, a check, a radio or an indicator bar.

## 007 · Dialog and BottomSheet
- **Decision:** Dialog (sm 400, md 560, lg 720) and BottomSheet (menu | dialog). Below md (768px), a Dialog opens as a BottomSheet with the dialog variant. Destructive confirmations swap the main Button to danger and use `role="alertdialog"`; there's no extra variant.
- **Why:**
  - Dialog widths come from new Primitive tokens `--container-sm`, `--container-md` and `--container-lg`, so Tailwind's `max-w-sm/md/lg` map to them.
  - Phones get a sheet anchored to the thumb, as in Spectrum (Tray) and Material 3 (bottom sheet). In code, render React Aria's Modal on larger screens and a bottom sheet on phones.
  - Option has a `variant` (default | danger) for destructive actions in BottomSheet menus: Text and Icon Danger tokens, with `Background/Danger/Subtlest` on hover. danger has no selected state.
  - The BottomSheet handle uses `Border/Neutral/Default` as its fill, and it's decorative. Swiping down is only a shortcut, so a visible way to close is always there.

## 008 · Menu, MenuItem, Tag and CloseButton become full components
- **Decision:** Menu (with MenuItem), Tag and CloseButton each get their own page and docs. Option is renamed MenuItem. Tag's `isRemovable` becomes `removable` and its `highlight subtle` variant becomes `highlight-subtle`. Spinner stays the `loader-circle` icon in Figma, with a small `Spinner` wrapper in code.
- **Why:**
  - MenuItem now serves Select, BottomSheet and action menus, including a danger variant, so it's no longer only part of Select. The name matches React Aria's action menus; in a Select the same look renders as a `ListBox` of `ListBoxItem`s.
  - Tags appear on their own in the portfolio (skills, categories, filters), as a React Aria `TagGroup`.
  - CloseButton is used by Input, Select, Dialog and BottomSheet.
  - `removable` matches `clearable` and `optional`; values stay lowercase without spaces.

## 009 · Highlight-coloured Spinner on neutral surfaces
- **Decision:** the Spinner uses `Icon/Highlight/Default` inside Select and on subtle, secondary and tertiary buttons (including unselected IconButtons). On strong fills it keeps the label colour.
- **Why:**
  - A small, short-lived brand accent makes loading easy to spot, as in Material, Spectrum and Carbon.
  - It clears 3:1 for graphics: 5.4:1 on Base and 4.8:1 on Subtle in Light, 5.3:1 and 4.6:1 in Dark. On dark or saturated fills violet would clash, so the label colour stays there.

## 010 · NavBar and NavBarItem
- **Decision:** NavBar is a full component with `breakpoint` (md | base) and `scrolled` (false | true), both design only. md is 64px tall with md NavBarItems (40px); base is 56px with the theme and menu IconButtons, and the menu opens a BottomSheet. NavBarItem gains an md size (40px, radius-md, padding space-4) next to sm (32px); the label stays 14px. The Header page is renamed NavBar.
- **Why:**
  - The two heights come from existing size tokens (size-4xl, size-3xl) through a variant, so no new token is needed. In code one NavBar switches height in CSS at md (`h-14 md:h-16`).
  - 40px items match the other md controls and the 64px bar; 14px labels keep long links ("Design system") compact.
  - `scrolled` adds a 1px `Border/Neutral/Subtle` bottom border from the scroll position (`data-scrolled`).
  - The language switch is a tertiary Button (globe, current language, chevron-down) that opens a Menu of languages; each item links to the translated page with `lang` and `hreflang`.

## 011 · BottomSheet handle and subcomponent insets
- **Decision:** the BottomSheet Handle is 40 × 4 (`space-10` × `space-1`). Its 16px HandleArea always stays; `showHandle` hides only the Handle, so the header keeps its top space. Every subcomponent container (sets and `Component Frame`s) uses the same insets as main component sets: 32px left and right, 24px top and bottom.
- **Why:**
  - Material 3 and iOS use about 32–36px handles. 40px is a touch wider, which reads better on a 390px sheet while staying close to the norm (48px was tried and felt too wide).
  - Hiding the whole HandleArea left the header touching the sheet's top edge.
  - One inset rhythm across main and subcomponent frames keeps the docs consistent; 24px still leaves room for the FocusRing halo.

## 012 · Slots in Dialog and BottomSheet, and ModalOverlay
- **Decision:** Dialog and BottomSheet use Figma slots: `children` (the body) and `footer` (Buttons only). Dialog's `description` and `showDescription` properties are gone; the description is the slot's default content. `showFooter` stays on both, design only. The scrim becomes `ModalOverlay`, a subcomponent homed on Dialog (placement center | bottom, with a `children` slot) and reused by BottomSheet. The `Surface/Scrim` token keeps its name.
- **Why:**
  - Slots cover longer menus, three-button footers and extra content (cards, forms) without more variants or detached instances, and they map one to one to React props.
  - `ModalOverlay` matches React Aria's name and layer order (ModalOverlay > Modal > Dialog), and gives designers one instance to drop into a screen instead of a loose rectangle.
  - The token stays `Surface/Scrim`: tokens name the visual role, components name the pattern, and `Surface/Overlay` is already the Dialog's own surface, so renaming it would clash.

## 013 · MenuItem selection and Menu slot
- **Decision:** MenuItem's `state=selected` is replaced by `selection` (none | check | checkbox | radio) and `selected` (false | true); `state` keeps default, hover and disabled. MenuItem also gets an optional description line, Tag, shortcut and submenu chevron. Menu takes its MenuItems in a `children` slot. There's no separate Dropdown component.
- **Why:**
  - Selection style follows what the menu does: check for a Select, radio for sorting, checkbox for filters, none for actions. It maps straight to React Aria's `selectionMode` and `selectedKeys`.
  - Existing instances were renamed in place (default → selection none, selected → check, selected true), so nothing was relinked.
  - A dropdown is a trigger (Button, IconButton or NavBarItem) plus a Popover and Menu, as in React Aria; a second component would duplicate Menu.

## 014 · Tooltip, SegmentedControl, MenuSectionHeader and doc labels
- **Decision:** Tooltip and SegmentedControl become official components with their own pages; MenuSectionHeader becomes a Menu subcomponent (body/xs/xs-bold, Text/Neutral/Subtlest). Tooltip has no arrow and one dark style, sits 8px from its trigger, and wraps to two centred lines at most within the new `Container/container-xs` (240px). SegmentedControl takes its items in a `children` slot. Left and right helper labels in docs hug their text and never wrap; up and down labels wrap to two lines at most.
- **Why:**
  - An arrow adds little when the tooltip sits right next to its trigger, and one style keeps contrast simple in both modes.
  - Two centred lines keep tooltips short; anything longer belongs in a Popover or on the page.
  - Bold at 12px separates section headers from 14px items; Subtlest grey keeps them quiet.
  - Labels that never wrap keep every doc row the same height and easy to scan.

## 015 · actions instead of footer
- **Decision:** the Buttons slot on Dialog and BottomSheet is `actions` (was `footer`), and its toggle is `showActions` (was `showFooter`). Renamed in place, so instances keep their content.
- **Why:**
  - The slot only takes Buttons, and "actions" says what it holds; a footer can hold anything. MUI calls it DialogActions, and React Spectrum keeps the buttons (ButtonGroup) apart from a Footer for extras.
  - It matches the `actions` prop already used on NavBar.

## 016 · Semibold links
- **Decision:** the link text styles `link/xs-regular`, `link/sm-regular` and `link/md-regular` become `link/xs-semibold`, `link/sm-semibold` and `link/md-semibold` (renamed in place, so every link in the three files updates). The bold link styles stay for emphasis.
- **Why:** links sit inside regular body text; semibold plus the underline and `Text/Info/Default` makes them easier to spot without shouting, and matches the weight of other interactive labels (Buttons, NavBarItems).

## 017 · Autocomplete, and the NavBar on the Layout margin
- **Decision:** Autocomplete is a new component: an Input-style field (md | lg) with typing and loading states, the search icon and clearable on by default, and suggestions in a Menu 4px below. The NavBar's side padding now uses the Layout `margin` token instead of fixed spacing.
- **Why:**
  - React Aria's Autocomplete is a text field whose suggestions help; its ComboBox picks from a list, which our Select already covers with its typing state. A plain search box stays an Input.
  - With the NavBar on the same margin as page content (16 / 32 / 32), the logo lines up with the content at every width. The values in each breakpoint are unchanged.
  - The full NavBar needs 814px, so it overflows a 768px tablet; showing the menu button below lg (1024px) was later adopted (020).

## 018 · MenuMessage for empty and loading menus
- **Decision:** MenuMessage is a Menu subcomponent (size sm | md | lg, variant empty | loading) that fills the Menu's slot when nothing matches or results are loading. It replaces the disabled MenuItem used for "No results". Select now has a Usage section showing opened, no results and loading.
- **Why:**
  - MUI shows "No options" and "Loading…" rows, Polaris has a loading state in its list, and React Aria has renderEmptyState and ListBoxLoadMoreItem. None of them use a fake option.
  - A disabled MenuItem would be read as an option you can't pick; a message row is just text, announced politely, and can't be focused.

## 019 · NavBar uses sm NavBarItems and a wider logo gap
- **Decision:** the NavBar's links use NavBarItem sm (32px) at every breakpoint; md (40px) stays in the set for larger bars but isn't used in this project yet. The gap between the logo, the links and the actions is `space-8` (32px, was `space-6`).
- **Why:** smaller items keep the bar calm next to the 40px actions, and the extra gap separates the logo from the links. The full bar now needs 798px (was 814px), so it still overflows a 768px tablet and fits at 834px.

## 020 · NavBar switches to the full bar at lg
- **Decision:** NavBar's `breakpoint` values are now `lg | base` (was `md | base`). The full bar shows from lg (1024px); below that, tablets and phones get the base bar with the menu button and a BottomSheet. In code the bar switches at lg (`h-14 lg:h-16`).
- **Why:**
  - The full bar needs 798px, so it overflows a 768px tablet and is tight at 834px. Switching at lg gives it room at every width.
  - It uses the existing Breakpoint token (lg = 1024px), so no new token or exception is needed. The Layout `margin` is unchanged (16 / 32 / 32), so tablets keep 32px sides.

## 021 · Motion tokens, Docs kit naming and doc frames that don't clip
- **Decision:**
  - Motion tokens are official, as Primitive variables hidden from the pickers: `duration-fast | moderate | slow | slower` (100 / 200 / 300 / 400ms), `ease-standard`, `ease-enter`, `ease-exit`, `ease-expressive` (`cubic-bezier(0.4, 0.14, 0.3, 1)`) and `delay-tooltip` (700ms). They're documented on a new Motion page in Foundations, which replaces the draft.
  - Page transitions (View Transitions API) reuse `duration-slow` and `ease-standard`, so they need no token.
  - Docs kit properties follow the component naming rules: lowercase camelCase names (`showDescription`, `✏️ headline`) and lowercase values (`variant: code-tag`, `side: right`).
  - Doc frames and component sets have Clip content off, so shadows and focus halos show. Only device `Example Canvas` frames clip.
  - HelperLabels next to examples are a fixed 160px wide and wrap to two lines at most; matrix row labels stay on one line.
- **Why:**
  - Timing follows Carbon's productive motion and the curves are Material 3's standard set. The expressive curve (Carbon "expressive") is for a few portfolio moments, such as a case study opening; components never use it.
  - One fixed width for example labels means every example starts at the same offset, so rows read as a grid, whatever the label length.

## 022 · Workspace tooling: pinned pnpm, ESLint flat config, Prettier
- **Decision:**
  - `packageManager` pins pnpm 10.34.9 exactly; Node 26 comes from `.nvmrc`.
  - ESLint uses a root flat config (`eslint.config.mjs`) with `typescript-eslint`. Its `no-restricted-syntax` rules turn these into errors: Tailwind arbitrary values, properties and variants (`p-[13px]`, `[&>svg]:size-4`), numeric durations and delays (`duration-150`, `delay-300`), and inline `style` props.
  - Prettier uses single quotes and a 100-character line.
  - TypeScript is pinned to 6.x.
- **Why:**
  - An exact pnpm version keeps local installs and the Pages workflow identical.
  - The class rules match on string literals and template strings, so they also catch classes built in helper calls (`cn(…)`, variant maps) without depending on a Tailwind plugin.
  - `typescript-eslint` doesn't support TypeScript 7 yet (its peer range stops below 6.1), so TypeScript stays on 6.x until it does.
  - The generated token files, fonts and build output are ignored, since they're never edited by hand.

## 023 · Storybook 11 in `packages/ui`, with relative asset paths
- **Decision:**
  - `packages/ui` is a Vite 8 + React 19 + TypeScript 6 library (`vite build`, ES module output), and Storybook 11 (`@storybook/react-vite`) runs from the same Vite setup with the docs, a11y and themes add-ons.
  - Light and Dark switch with `withThemeByDataAttribute` on `data-theme`. Viewports come from `.storybook/viewports.ts`: phone (390), md (768) and lg (1024). Accessibility violations fail in tests (`a11y.test: 'error'`).
  - Storybook builds with `base: './'`, so the same output works at `/design-system/` on `edupgferreira.github.io/studio-ds` and on the custom domain.
  - The package's `exports` still point at `src`, so the portfolio imports the source straight from the workspace.
- **Why:**
  - Relative paths mean no base-path setting changes when the domain moves.
  - The phone width is the 390px used in the Figma examples; md and lg are the Breakpoint tokens. The list moves to generated tokens once the token build exists.
  - Tailwind (`@tailwindcss/vite`) is installed, but no Tailwind CSS is imported yet. The first import comes with `theme.css`, which resets the defaults, so no default class can reach the build.

## 024 · How the Foundations tokens are exported
- **Decision:**
  - The Foundations variables, text styles and effect styles are exported read-only through the Figma MCP with `docs/handoff/tokens/figma-export.js`. One line of JSON per record, in chunks of about 15 KB, each with a byte count and checksum that Figma returns and `scripts/tokens/checksum.mjs` reproduces.
  - `pnpm tokens:ingest` turns the raw lines into `variables.json`, `text-styles.json` and `effect-styles.json`. Aliases stay as `{ "alias": … }`, HTML escapes in descriptions are removed, and numbers are rounded to four decimals.
  - `pnpm tokens:check` runs the token checks with Node's built-in test runner. They cover counts, aliases, code-syntax names, the 4px spacing step, the breakpoints, motion values, and that every text and effect style equals its bound variables. They also check that the font files exist.
  - The check for the Familjen Grotesk files is marked `todo` until the files are added, so it is reported without failing.
- **Why:**
  - The REST Variables API needs an Enterprise plan, and the MCP truncates large results, so small chunks and checksums are the way to be sure nothing was mistyped between Figma and the repo.
  - The JSON is the single input to the token build. The tests mean a Figma change that breaks an assumption (a renamed variable, a style no longer bound, a missing mode) fails here, not in the CSS.
  - Rounding removes float noise (`-1.9199999570846558`) and keeps every real value.

## 025 · `--spacing` and border-width variables
- **Decision:**
  - A new Primitive variable, `Spacing/space-unit` = 4, defines the base step. Its code syntax is `var(--spacing)`. It has no scopes and is hidden from publishing, so it never appears in a Figma picker. Spacing and Sizing keep their raw values and their `calc(var(--spacing) * N)` code syntax.
  - The Border width variables get the code syntax `var(--border-width-1)`, `var(--border-width-2)` and `var(--border-width-4)` (it was the raw `1px`, `2px` and `4px`). Their values are unchanged.
  - `pnpm tokens:check` now fails if any code syntax is a raw value, or uses a CSS variable that no variable defines.
- **Why:**
  - The 30 `calc(var(--spacing) * N)` values had nothing defining `--spacing`, so every one of them would have resolved to nothing. The unit is 4px because every `space-N` is exactly N × 4px, and it matches Tailwind's own `--spacing` base.
  - Hand-written CSS can only use `var(--…)` tokens (decision 002), and a raw `1px` isn't one. Tailwind v4 has no border-width theme namespace, so the theme step maps `border`, `border-2` and `border-4` to these variables with custom utilities.
  - The unit is code only. Binding it to a layer would hide which `space-N` a gap really is, so it has no scopes. Nothing in the Components or Icons files uses it, and the library does not need republishing for the code build, which reads the Foundations file directly.

## 026 · How the token CSS is built, and its units
- **Decision:**
  - `pnpm tokens` writes `primitive.css`, `semantic.css` and `layout.css` from `docs/handoff/tokens/variables.json`. Property names are each variable's WEB code syntax. Semantic and Layout values point at Primitives with `var(--…)`; Dark is written in full under `[data-theme="dark"]`.
  - Units are set in one table in `scripts/tokens/build.mjs`:
    - **rem** for font size, line height, letter spacing, `--spacing` (0.25rem) and containers, at 16px = 1rem;
    - **px** for radius, border width, breakpoints and blur;
    - **ms** for durations and the tooltip delay.
  - Blur is half the Figma value (`blur-lg` is 40 in Figma and `20px` in CSS), as the Figma descriptions say.
  - Font families get a generic fallback after the Figma name (`"Aileron", sans-serif`; `monospace` for code). Font weights are the numbers in the descriptions (Light 300, Regular 400, SemiBold 600, Bold 700).
  - Spacing and Sizing have no property of their own. `--spacing` is the only one, and a Layout value that points at a space becomes `calc(var(--spacing) * 4)`.
  - Layout's md and lg overrides sit in media queries whose widths are written out from the Breakpoint tokens when the file is built, because a media query can't read a variable.
  - A kind of token with no unit rule stops the build, so a new group is a decision, not a guess.
  - `pnpm tokens:browser` applies every token in Chromium, in Light and Dark at 390, 768 and 1024px, and compares the computed values with the export.
- **Why:**
  - rem keeps type and layout in proportion when someone raises their browser's default text size. The Figma descriptions already give rem next to px (`12px (0.75rem)`, `-1.92px = -0.12rem`), and the generated values match those figures exactly. At the default size nothing differs from the px design. Switching a group back to px is one line in the unit table.
  - Radius, borders, blur and breakpoints are fixed measures that should not follow text size.
  - A fallback keyword keeps text readable while a font loads, and it is not a design value.
  - Tests compare the generated files with a fresh build, so a hand edit fails the check.

## 027 · The Tailwind theme, class names and the shared styles
- **Decision:**
  - Tailwind's default theme and its preflight are never imported (`theme.css` imports only its utilities), so no default token can exist. `theme.generated.css`, built from the Figma export, holds every mapping, starting with `--*: initial`.
  - **Colour** has one namespace per role, so the same name gives a different token by prefix: `bg-neutral-strong`, `border-neutral-strong`, `icon-neutral-strong`. The role is the prefix and the token name follows it (`Background/Neutral/Base` is `bg-neutral-base`, `Text/Neutral/Subtle` is `text-neutral-subtle`). A Surface token drops its role (`bg-scrim`, `bg-base`, `bg-blur`). Icons get an `icon-*` utility, not `text-icon-*`. Primitive colours are not classes.
  - **Spacing** is the steps `--spacing-0` to `--spacing-20` (each `calc(var(--spacing) * N)`), not Tailwind's open-ended multiplier, so `p-37` and `p-0.5` don't exist.
  - **Tokens that share a name with a Tailwind theme key** (`--radius-md`, `--text-xs`, `--ease-standard`…) go into the theme with their value, written by the same code as `primitive.css`. Mapping them with `var()` would make a variable that points at itself.
  - **Text styles** become utilities named after Figma without the group path (`body-md-regular`). **Shadows** are `shadow-xs` to `shadow-xl`, and the blur styles are `blur-bar`, `blur-raised` and `blur-floating` (a background blur, plus the shadow of the same size). `effects.css` switches the shadow variables with the theme, so one class serves Light and Dark. The generator stops if a blur style's shadows match no shadow style, or if Light and Dark differ in more than colour.
  - **Border widths:** `border-1`, `border-2` and `border-4` use the tokens, and `border` and its sides are overridden to use Border width 1.
  - **Motion:** `duration-*` and `delay-*` keep pointing at the variables, so one media query (`motion.css`) collapses every duration to `duration-fast` under reduced motion. `animate-spin` is the one linear motion.
  - **Focus ring:** `focus-ring-edge` and `focus-ring-outside`. The line is a 1px outline (offset −1px, or 2px), the halo a box-shadow (4px, or 6px). They are added behind a variant (`data-focus-visible:`), merge with a shadow-* on the same element, and need no border, pseudo-element or `relative`. The 2px gap of the outside ring carries the halo's 12% tint, in Figma and in code (decision 028).
  - **Touch target:** `touch-target`, a centred `::before` of `calc(var(--spacing) * 12)`, on a `relative` control.
  - **Base styles:** our own small reset using tokens only, since preflight carries Tailwind's default font stacks. The page defaults are body/md/md-regular on Surface/Base.
  - **Fonts:** `@font-face` for exactly the families and weights the text styles use, checked by a test in both directions.
  - **Lint:** Stylelint blocks raw lengths, colours, times and curves in hand-written CSS (a few Figma-allowed values are marked in place with a reason). ESLint also blocks, in `packages/` and `apps/`, the bare-number classes Tailwind can't switch off: `-px` classes, border widths other than 1, 2 and 4, and `ring-N` / `outline-N`.
  - **Storybook viewports** are generated from the Breakpoint tokens, plus a phone preview at 390 (the Figma frame width, not a breakpoint).
- **Why:**
  - Not importing the default theme is stronger than resetting it, and a test compiles the real stylesheet to prove no default class, palette or font stack exists.
  - The three roles need their own namespaces because `Background`, `Text` and `Border` tokens share names. Generating the mapping from the export means a new token gets its class without anyone editing a list.
  - Outlines follow the radius, stay visible in forced-colours mode and don't depend on a border; a pseudo-element halo was tried first and sat 1px out of place on bordered controls.
  - `pnpm tokens:check` (100 checks), `pnpm tokens:browser` (over 1,000 computed-style checks in Chromium) and the lint-rule tests keep all of this honest.

## 028 · Figma shows exactly what the code does
- **Decision:** where the code differs from Figma and the code's version is the one we ship, Figma is changed to match, so that any change is asked for from a design that already shows the real result.
  - **FocusRing:** the component has a new hidden shape, `HaloGap`, inset 2px from the ring frame with a 2px outside stroke (bound to `border-width-2`) in the halo's colour at 12%. It is switched on, with the control's radius, in every instance where the ring sits 2px outside (109 instances: Button, IconButton, Input, Select, Autocomplete, Tag, Checkbox, Radio and Switch). Edge rings are unchanged. The description says so.
  - **Motion page:** the code block now shows the real files: `theme.generated.css` (`--*: initial` and the easing curves, then `@theme inline` for `duration-*` and `delay-*`), `theme.css` (`animate-spin`), `primitive.css` and `motion.css`.
  - **Paragraph spacing:** removed from `body/md/md-regular` (it was 8). No text style carries paragraph spacing or indent for now, and a test keeps it that way.
- **Why:**
  - The only difference between the two focus rings was the tint in the gap, which a box-shadow can't leave clear. Matching Figma to code costs nothing in code, and the design now shows what will ship.
  - A code sample that differs from the real theme sends people looking for a `@utility` that doesn't exist.
  - Paragraph spacing isn't a CSS property, so one style carrying it made Figma promise something the code doesn't do.
- **Note:** changes in the Foundations file reach the other files when the library is published in Figma. The FocusRing changes are in the Components file itself.


## 029 · FocusRing corners: tokens where they exist, one documented exception
- **Decision:**
  - The HaloGap in all 109 outside rings is bound to its control's radius token (`radius-xs`, `radius-sm`, `radius-md`, `radius-lg` or `radius-full`). It had been set to raw numbers.
  - The offset ring and its Halo keep radius + 2px (6, 10, 14 and 18px; full stays `radius-full`). These stay the only raw values in the system, as the docs already allowed. No offset radius tokens are added.
  - In code the gap is `var(--border-width-2)`, the same token as the HaloGap stroke in Figma, so `focus.css` has no raw value or Stylelint exception left. The ring's radius needs no value: the browser draws an outline at radius + offset by itself.
  - The FocusRing description, its doc column, the Foundations focus note, the Focus Halo description, `CLAUDE.md` and the styles README now say so.
  - Text and effect style descriptions in Foundations name their generated classes (`body-md-regular`, `shadow-md`, `blur-floating`), and the Semantic notes and Input's Responsive text use the class names from decision 027.
- **Why:**
  - Figma can't add 2px to a variable. New tokens would exist only to feed Figma, and code would never use them. One documented exception is simpler, and the owner chose it.
  - Using the border width token for the gap keeps code and Figma on the same token.
- **To do (Claude Code):** run `pnpm check`, which couldn't run here. After Foundations is published, refresh the token export, because some descriptions changed.

## 030 · The Foundations pages in Storybook
- **Decision:**
  - The pages (Colour: primitives and semantic; Typography: overview and specs; Spacing, sizing and layout; Radius and border; Effects; Motion; Icons) are React stories in `packages/ui/src/foundations/`. They read the same exported JSON the CSS is generated from, so they can't disagree with the build. Colours, widths and sizes are drawn with classes generated from the tokens (`doc.generated.css`), so nothing uses an inline style, and the pages show the real utilities (text styles, shadows, blur styles, radius, motion).
  - Storybook has its own stylesheet, `storybook.generated.css`: the real styles, the docs styles and a safelist of the utilities the pages build names for.
  - Light is now on `:root` and on `[data-theme="light"]` (semantic colours and shadows), and `color-scheme` follows any themed container. A Light panel and a Dark panel can sit side by side on one page, whatever the toolbar says.
  - Icons come from the Icons & Media file: `docs/handoff/tokens/icons.json` (108 Lucide names with their component names) is generated into `icons.generated.ts`, which imports each icon by name. The custom Pix icon is the SVG from Figma (`docs/handoff/icons/pix.svg`) as `Pix`, with `size` and `color` like a Lucide icon, exported from `@studio/ui`.
  - `pnpm storybook:check` opens every page in the built Storybook, in Light and Dark, and checks that nothing errors, every token is on its page, the colours, type styles and shadows the browser draws are the exported ones, and that axe finds no WCAG 2.1 A or AA violation.
  - Figma's Effects page labelled the light shadows `#24242E`; the tokens are black at 4 to 14%, so the 10 labels now say `#000000`.
- **Why:**
  - The brief asks for pages rendered from the token files, and one check of the real pages in a real browser is stronger than reading the code.
  - Utilities are only written when a class appears in the source, and the pages build class names from data, so the safelist is generated from the same data.
  - Nested themes make the Light and Dark values comparable without switching the toolbar.
  - The tests also check the data the pages use (the icon list, the Pix paths), so a Figma change that breaks them fails before it reaches a page.

## 031 · Component build order (session 2)
- **Decision:** components are built in this order, each with its docs page, all states and tests, and pushed after each step:
  1. Divider, Spinner and Button.
  2. IconButton and CloseButton.
  3. Logo and NavBarItem.
  4. Tag.
  5. The menu family: MenuItem, MenuSectionHeader, MenuMessage and Menu.
  6. The overlays: BottomSheet, Dialog and Tooltip, then NavBar.
  7. The rest: Input, Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, SegmentedControlItem, SegmentedControl, Select and Autocomplete. MenuItem's `checkbox` and `radio` selection modes are added here, once Checkbox and Radio exist.
- **Why:** the owner's order was checked against the Figma descriptions and changed where a component needs another one that did not exist yet:
  - Button has a loading state, so Spinner comes with it.
  - NavBar's language button opens a Menu and its phone menu opens a BottomSheet, so NavBar comes after the overlays. NavBarItem has no such need and stays early.
  - MenuItem can show a trailing Tag, so Tag comes first.
  - MenuItem's `checkbox` and `radio` selection draw a Checkbox or Radio, so those two modes wait for them.
  - NavBar needs a logo, so the owner asked for a `Logo` component before NavBar.
- **To do (owner):** create the z-index tokens in Figma before NavBar and the menus (sticky bar, popovers, overlays and tooltip all stack). See "To settle" in `docs/handoff/README.md`.

## 032 · How components are written and tested
- **Decision:**
  - **Props:** the Figma names, in camelCase, with lowercase values (`variant`, `size`, `orientation`). Figma text properties drop the ✏️ (`label`). The states that come from props use React Aria's names: `isDisabled`, and `isLoading` (Button, and the others that load). They are not Figma properties, because `state` is design only.
  - **Icons:** `iconBefore` and `iconAfter` take an icon component (`IconComponent`: a lucide-react icon or `Pix`), not an element, so the component sizes and colours the icon with token classes. They are `aria-hidden`.
  - **Class names:** every class is a full literal in a lookup table (`variants`, `sizes`), so Tailwind sees it and the lint rules check it. `cx()` only joins them. Components don't take a `className` or `style`, so a consumer can't add a value that isn't a token.
  - **React Aria:** each component wraps the React Aria component for its pattern (Button, Separator). Hover, pressed, focus and disabled come from its `data-*` attributes. `isLoading` is React Aria's `isPending` (presses are ignored, the button stays focusable), and `aria-busy` is set on the element, because React Aria doesn't pass it through.
  - **Spinner** is exported (`Spinner`, with `size` and `tone`), because Button, IconButton and Select share it. It is `aria-hidden` and keeps turning under reduced motion.
  - **Divider** adds `decorative`, which renders an `aria-hidden` element instead of a separator (the Figma description allows it).
  - **Tests:** `pnpm build:ui && pnpm components:check` opens every component story in the built Storybook, in Light and Dark, and checks the sizes, radius, padding, colours (resolved from the tokens, per variant and state), type, touch target, focus ring, and the mouse and keyboard behaviour. Every story also gets axe (WCAG 2.1 A and AA) and a console check. The expected values are the ones bound in Figma. `scripts/storybook/harness.mjs` is shared with later checks.
- **Why:**
  - The same real browser that checks the Foundations is the one that can prove a class draws what Figma says, so no new test library is added.
  - Resolving expected colours through the tokens means a Dark mode mistake fails too.
  - The checks were tried against deliberate mistakes (a wrong hover colour, a missing touch target) and caught them.
- **To do (owner):** `opacity-0` hides a loading Button's content, as Figma does (0% opacity). Opacity tokens don't exist yet, so the class is still allowed; it moves to a token when you add them.

## 033 · Opacity and z-index tokens
- **Decision:**
  - **Opacity:** two Primitive variables, `Opacity/opacity-0` (0) and `Opacity/opacity-100` (100). They're scoped to layer opacity, published, and have the code syntax `var(--opacity-0)` and `var(--opacity-100)`. The 81 layers at 0% in Components get bound to `opacity-0` once Foundations is published:
    - a loading Button's content
    - a loading IconButton's icon
    - an unselected MenuItem's check
  - **Z-index:** five code-only Primitive variables, with no scopes and hidden from publishing, like `space-unit`:
    - `z-base` 0
    - `z-sticky` 100, the NavBar
    - `z-overlay` 200, ModalOverlay with Dialog or BottomSheet
    - `z-popover` 300, Menu and the Select and Autocomplete lists
    - `z-tooltip` 400
  - **Documentation:** both groups are documented on Primitives / Effects in Foundations.
- **Why:**
  - **Opacity:** an audit found 0% to be the only opacity used. Anything see-through is already a colour token (Alpha primitives, Surface/Blur, the Focus Halo), and disabled states have their own colour tokens. A wider scale would invite greying things out with opacity and unpredictable contrast.
  - **Z-index:** popovers sit above overlays, so a Select inside a Dialog opens over it and the NavBar's language Menu opens over the NavBar. Tooltips sit on top of everything. Steps of 100 leave room for a new layer, such as a toast.
- **For Claude Code:** refresh the export after Foundations is published, and give both groups a unit rule (opacity: 0–100 becomes 0–1; z-index has no unit). The variable descriptions suggest the class names (`opacity-0`, `opacity-100`, `z-sticky`, `z-tooltip`…). Use them, or record a different choice. Lint should block every other `opacity-N` and `z-N`.
- **Done (Claude Code):**
  - The export is refreshed: 230 Primitive variables (the 7 new ones), and the Semantic order follows Figma. Text and effect styles were unchanged.
  - Opacity 0 to 100 becomes `0` and `1` in CSS; z-index is written as a plain number (`--z-base: 0` … `--z-tooltip: 400`). Both are in `primitive.css`.
  - The classes are `opacity-0`, `opacity-100`, `z-base`, `z-sticky`, `z-overlay`, `z-popover` and `z-tooltip`. Tailwind's key for z-index is `--z-index-*`, so the theme maps `--z-index-sticky` to `var(--z-sticky)`.
  - ESLint now blocks every other `opacity-N`, every `z-N` (including `z-0` and `-z-10`), and an opacity modifier on a colour (`bg-neutral-base/50`). Tailwind can't switch off its bare numbers, so the lint rule is what enforces this.
  - The Effects page in Storybook shows the seven tokens.
  - This entry was numbered 030 by the other session, which collided with "The Foundations pages in Storybook". It is 033 here.

## 034 · IconButton and CloseButton
- **IconButton selection:** `subtle`, `secondary` and `tertiary` can be a toggle. Passing `isSelected`, `defaultSelected` or `onChange` makes it one (`aria-pressed`). The types forbid these props on the other variants. A selected IconButton looks the same for all three: `Background/Neutral/Strong`, `Icon/Neutral/Inverse`, no border, 2px outside focus ring. Selected and disabled uses `Background/Neutral/Selected`.
- **Selected replaces the variant classes** instead of adding to them, so two fills never compete in the CSS.
- **Labels:** `label` is required on both and becomes the `aria-label`. Icons are `aria-hidden`.
- **Loading:** the icon is hidden with `opacity-0` (keeping its space) and a Spinner sits on top. Presses are ignored, focus is kept.
- **CloseButton:** `sm` is 24px and `md` is 32px, round, with the hover circle and icon colour from Figma. The 24px size has no touch-target growth (it meets WCAG 2.5.8).
- **Tests:** `pnpm components:check` now covers both (866 checks).

## 035 · Supported Node versions
- **Decision:** the root `package.json` has `"engines": { "node": ">=22.12", "pnpm": ">=10" }`. Node 22.12 is the lowest version Vite 8 supports; the project is developed and deployed on Node 26 (`.nvmrc`, CI).
- **Why:** it says plainly that Node 22 works (the cloud sandbox runs on it), and warns anyone on an older Node. It is a floor, not a pin, so moving up to 24 or 26 needs no change. Node 22 reaches end of life in April 2027, and the floor can rise then.
- **Not enabled:** `engine-strict`, so pnpm warns instead of refusing to install.

## 036 · Logo and NavBarItem
- **Logo** (read from the Foundations file, node 689:678): a tile in `Background/Neutral/Strong` with the mark in `Icon/Neutral/Inverse`. Sizes md 24, lg 32, xl 40, 2xl 48, 4xl 64. The radius steps up with the size (`radius-xs` for md and lg, `radius-sm` for xl and 2xl, `radius-md` for 4xl). The mark is one SVG on a 24 by 24 grid that scales with the tile. Figma smooths the tile's corners and CSS cannot, so the corners look slightly tighter in code.
- **Logo label (my choice):** `label` is optional. With it the Logo is an image with that name. Without it the Logo is hidden from screen readers, for use inside the NavBar's "Home" link, which names itself.
- **NavBarItem:** with an `href` it is a React Aria `Link` (`<a>`). With `iconAfter` it is a `Button` with a 16px chevron-down, for an item that opens a Menu (the Menu comes in step 5, and `MenuTrigger` will add `aria-expanded` and `aria-haspopup`). The two are separate types: a link cannot take `iconAfter`, and a menu item cannot take `href`.
- **Selected** is `isSelected` (React Aria naming, as in IconButton) and sets `aria-current="page"`. The fill is `Background/Highlight/Selected`, kept on hover, and the label is `Text/Neutral/Default`. The weight never changes.
- **No disabled state:** the design has none, so there is no `isDisabled` prop.
- **Chevron colour:** `Icon/Neutral/Subtle` (`icon-neutral-subtle`) in every state, selected included, as the owner specified.
- **Selected replaces the default look** (hover included) instead of adding to it, so two fills never compete. This is the same rule as IconButton (decision 034).
- **Tests:** `pnpm components:check` now has 1011 checks. It covers every Logo size and NavBarItem size, state and focus ring, in Light and Dark.

## 037 · Space between NavBarItems
- **Decision:** NavItems in the lg NavBar now have a `space-2` (8px) gap between items, bound to `Spacing/space-2`. There was no gap before. The full bar now needs 822px (was 798px), so it still fits from lg (1024px) and the burger below lg is unchanged. The NavBar and NavBarItem descriptions and the NavBar docs say so.
- **Why:** with no gap, the hover and selected fills of neighbouring items touched or looked joined.
- **For Claude Code:** the NavBar's link row is `flex gap-2`.
## 038 · Every Storybook control must work
- **Rule:** each prop of a component has a working control in its first story (Playground), or is switched off on purpose (`defaultSelected` and `onChange` on IconButton, and event handlers). Switching a prop must change what is drawn.
- **Icons:** Figma has `iconBefore` and `iconAfter` as on/off switches, so Button's controls are booleans that map to a lucide-react icon (Plus before, ArrowRight after). IconButton's `icon` is an instance swap in Figma, so its control is a pick from six lucide-react icons (Heart, Bookmark, Bell, Plus, Search, Settings). The components still take an icon component.
- **Test:** `pnpm components:check` walks every control of every component, sets each option through the URL and fails if nothing changes or the story logs an error. It also checks that the icon controls draw the icon they name. A new component's stories are covered without any new code.
- **Found by:** the owner, in the Button docs table (`iconBefore` and `iconAfter` had no control).

## 039 · Storybook's docs pages and interface use the Studio DS fonts and tokens
- **Problem:** the Autodocs pages and Introduction used Storybook's own theme (Nunito Sans, its colours), and Storybook's sidebar and toolbar did too, so only the Foundations pages looked like the design system.
- **Docs pages:** `src/foundations/docs.css` restyles them with tokens only: Familjen Grotesk (`display/md`) for the page title, Aileron for text, the heading sizes, links in `Text/Info/*`, code on `Background/Neutral/Subtlest`, the props table, controls and preview box. It follows Light and Dark. Stories inside a page (`.sb-unstyled`) are left alone, so a link-based component keeps its own look.
- **Storybook's interface:** `.storybook/manager.ts` sets Aileron and Source Code Pro, and `manager-head.html` loads the font files, served from `/fonts` (`staticDirs` in `main.ts`). The interface stays Storybook's light theme.
- **Introduction:** a Logo header, then cards that link to every Foundations page and every component page. Add a card when a component lands.
- **Not done:** the props table still lists every inherited React Aria prop (onPressStart, aria-*, form props). Hiding them is a separate choice.

## 040 · Tag
- **Parts:** `TagGroup` (React Aria `TagGroup` and `TagList`, a row of tags with `gap-2`) and `Tag` (`id`, `label`, `variant`, `iconBefore`, and `href` for a link). Figma has no group, so the `gap-2` between tags is my choice.
- **`removable`** is not a Tag prop. It is the group's `onRemove`: when set, every tag shows a ✕ and Backspace or Delete removes the focused tag. In Storybook `removable` is a boolean control that supplies the handler.
- **Hover** uses CSS `:hover`, because React Aria's Tag does not report hover. Hover and focus fills apply only to tags that are removable or links.
- **Text and icon on strong fills:** `new`, `highlight`, `danger` and `success` use `Text/Neutral/On Solid` and `Icon/Neutral/On Solid`. Figma binds `Inverse`, which turns near-black in Dark and fails contrast (3.40, 3.44, 3.42 and 2.69, against 4.5:1). Light is identical. Figma is not changed; the owner decides.
- **Focus ring:** React Aria makes every tag focusable, so the ring shows on all tags, not only interactive ones. Edge ring on `default`, outside ring on the others.
- **iconBefore colour:** unreadable in Figma (hidden), so it uses the label's icon family (`Icon/Neutral/Default` for default and neutral, `On Solid` on strong fills).
- **Link tag:** React Aria renders `div[role=row]` with `data-href`, not an `<a>`.
- **✕ hit area** is 20×16, as drawn.
- **Tests:** `pnpm components:check` now has 1264 checks, including every variant in Light and Dark, removing by ✕, Backspace and Delete, arrow keys and links.

## 041 · Menu, MenuItem, MenuSectionHeader and MenuMessage
- **Menu** is React Aria's `Popover` with a `Menu`, for actions: put it after a trigger inside `MenuTrigger` (Button, IconButton or NavBarItem). It opens 4px (`space-1`) below the trigger and sits at `z-popover`. `size` (sm, md, lg) sets the radius (`radius-sm`, `radius-md`, `radius-lg`). The 1px `Border/Neutral/Subtle` line is drawn inside by `::before`, so the 8px padding is measured from the outer edge, as in Figma. The shadow is `shadow-md`. `MenuPanel` is the same look without the popover, used by the stories to show a menu on the page (not exported from the package).
- **Size flows down:** MenuItem and MenuMessage take the Menu's size from a context unless they get a `size`, because Figma says to use items of the same size as the Menu.
- **MenuItem:** `label`, `description`, `shortcut`, `tag` (a static `new` Tag, `TagBadge`, because a React Aria Tag only works inside a TagGroup), `iconBefore`, `variant` (default or danger), plus React Aria's `isDisabled`, `onAction` and `id`. The submenu chevron appears when the item sits in a `SubmenuTrigger`. Selection comes from the Menu: `selectionMode="single"` draws the `check` look (fill `Background/Highlight/Subtle`, semibold label, trailing check, fill kept on hover, unselected check hidden with `opacity-0` so labels line up). `checkbox` and `radio` come later with the Checkbox and Radio. When they do, `single` on a Menu becomes `radio`, and the check look moves to the Select's list.
- **Hover is the keyboard-active item** (Figma), so `data-hovered` and `data-focused` share one fill and there is no focus ring on items.
- **Danger text on hover:** Figma's description says `Text/Danger/Default`, but its hover variants use `Text/Danger/Hover`. The code follows the variants. Icon stays `Icon/Danger/Default`.
- **Accessible name:** the item's name is everything it shows (label, description, shortcut), not only the label. React Aria's label and description slots made the name differ from the visible text, which axe flags (WCAG 2.5.3 Label in Name).
- **MenuSectionHeader** is React Aria's `Header`. Wrap a header and its items in `MenuSection` (re-exported from the MenuItem folder), and put a Divider between sections.
- **MenuMessage** goes in the Menu's `renderEmptyState`; the Menu's `isLoading` sets `aria-busy`. React Aria wraps the empty state in a `role="menuitem"` that cannot be focused.
- **Icon colours I chose:** Figma hides them. `iconBefore` is `Icon/Neutral/Default` (`Icon/Danger/Default` in danger, `Icon/Neutral/Disabled` when disabled), and the submenu chevron is `Icon/Neutral/Subtle`.
- **Not done: scrolling.** Figma says the list scrolls after about six items, but no token gives a maximum height (six md items are 240px, and spacing and sizing stop at 80px). Flagged for a token.
- **Not done: motion.** No enter or exit animation yet.
- **Tests:** `pnpm components:check` now has 1419 checks: sizes, radii, fills, text styles, parts, states and keyboard, in Light and Dark.

## 042 · Tooltip
- **Parts:** `Tooltip` (`label`, `placement`) and `TooltipTrigger`, React Aria's `TooltipTrigger` with `delay` set to `delay-tooltip` (700ms). Use `<TooltipTrigger><IconButton … /><Tooltip label="…" /></TooltipTrigger>`.
- **Look:** `Background/Neutral/Strong`, `radius-sm`, `space-1` by `space-2` padding, `body/xs/xs-regular` in `Text/Neutral/On Solid`, centred, `max-w-xs`, `line-clamp-2`, no arrow, 8px offset, `z-tooltip`. It fades in with `ease-enter` and out with `ease-exit` at `duration-fast`, through React Aria's `data-entering` and `data-exiting`.
- **Docs:** `placement` is code only in Figma, so the Playground shows the bubble alone (`TooltipBubble`, not exported) and its control is hidden; “On a trigger” shows the real thing.
- **Tests:** the 700ms delay, immediate show on keyboard focus, Esc, 8px offset, `aria-describedby`, the two-line clamp and the Figma values in Light and Dark. Playwright's `hover()` jumps onto an element without a pointer arriving, which React Aria ignores, so the check moves the mouse in steps.
- **Rest of step 6:** Dialog, BottomSheet and NavBar are not built yet.

## 043 · Dialog and BottomSheet
- **Parts:** `Dialog` and `BottomSheet`, each used inside React Aria's `DialogTrigger` (re-exported) after the trigger. `Dialog` takes `size`, `title`, `hideClose`, `actions`, `children` and `role` (`alertdialog` for destructive confirmations, which tapping the scrim does not close). `BottomSheet` takes `variant` (menu or dialog), `title`, `showHandle`, `showHeader`, `hideClose`, `actions`, `children`, `onAction` and `role`. Figma's `showClose` is `hideClose` in code, as its description says; `showActions` stays design only.
- **Overlay:** one internal `Overlay` (React Aria `ModalOverlay` and `Modal`, `fixed inset-0`, `bg-scrim`, `z-overlay`) is shared. It fades at `duration-moderate` (ease-enter in, ease-exit out). React Aria makes the page inert while it is open. `DialogPanel` and `BottomSheetPanel` are the same surfaces without the overlay, used by the stories so the controls show (not exported).
- **Phones:** below `md` a Dialog renders a BottomSheet (dialog variant). The width comes from the `--breakpoint-md` token, read from the page by `useBelowMd`, so 768px is not repeated in code. The Dialog's `actions` are passed on as they are; for a good phone result use `size="lg"` Buttons, and the sheet stacks them full width with the main action first (it reverses their order).
- **Menu sheet:** `variant="menu"` wraps its children in a React Aria `Menu` at size lg, so MenuItems work in it, and choosing one runs `onAction` and closes the sheet.
- **Border:** drawn inside by `::before`, as in the Menu, so the padding is measured from the outer edge.
- **Not done:** the sheet's device safe-area padding; the 90% maximum height (no token: the sheet only stops at the screen edge and scrolls); slide or scale motion (they only fade).
- **Docs pages** now start with the small Logo and “Studio Components”, like the Foundations pages' “Studio Foundations”, through one docs template (`DocsTemplate`) set in `preview.ts`.
- **Tests:** sizes, padding, radius, shadow, title, CloseButton, actions, handle, stacking, centring, scrim, inert page, focus trap, Esc, scrim tap, alertdialog and the phone switch, in Light and Dark where it applies.

## 044 · NavBarItem padding one step smaller, chevron follows the label
- **Decision:**
  - NavBarItem side padding drops one step: sm `space-2` (8px, was `space-3`) and md `space-3` (12px, was `space-4`).
  - The `iconAfter` chevron uses `Icon/Neutral/Subtle`, or `Icon/Neutral/Default` when selected, matching the label.
  - The `space-2` gap between items in the NavBar stays.
  - The full bar now needs 790px (was 822px).
- **Why:**
  - The tighter fill sits closer to the label.
  - With the gap equal to the padding, every fill edge sits 8px from its label and 8px from the next fill, and labels sit `space-6` (24px) apart. A 4px gap would bring neighbouring fills close enough to read as one segmented control.
- **For Claude Code:** NavBarItem sm is `px-2`, md is `px-3`; the chevron is `icon-neutral-subtle`, or `icon-neutral-default` when selected.

## 045 · LanguageButton padding: a NavBar-only exception
- **Decision:** in the lg NavBar, the LanguageButton (tertiary md Button: globe, "EN", chevron-down) has `space-2` (8px) side padding instead of the Button's `space-4`. Its height (40px), radius, gap, touch target and focus ring stay the Button's. Nothing else changes: Button keeps `px-4` everywhere else, and there is no new public Button size or variant. The full bar now needs 774px.
- **Why:** every item in the bar now has the same 8px side padding as the NavBarItems, so the hover fills line up. It's a tertiary Button, so the padding only shows on hover and press.
- **For Claude Code:** keep Button closed (no `className` prop). Implement the exception inside NavBar, for example a NavBar-internal `LanguageButton` built from React Aria's `Button` and Button's own style map with `px-2` in place of `px-4`, or an internal-only option that isn't exported or shown in Button's docs. Note the exception in the NavBar story docs.

## 046 · NavBarMenu: a full-page menu instead of a BottomSheet
- **Decision:**
  - Below lg (phones and tablets), the NavBar's menu button opens **NavBarMenu**, a new NavBar subcomponent, instead of a BottomSheet.
    - It fills the screen below the 56px bar on Surface/Base, with Layout `margin` side padding, `space-6` at the top and `space-8` at the bottom.
    - It has a `children` slot (MenuItem lg links with the current page checked, a Divider and the language link, `space-2` apart) and an `actions` slot (a primary lg Button at full width, at the bottom).
  - NavBar gains a design-only variant property, `menuOpen` (false | true), with one new variant, `breakpoint=base, scrolled=false, menuOpen=true`, where the menu icon becomes x.
  - **Docs:** NavBar's description, Properties table (`menuOpen` row) and Usage now show the full-page menu, and NavBarMenu has its own block with the dashed outline. NavBar's reused subcomponents now include MenuItem.
  - **Drafts:** the preview's "menu open" frame and its prototype use the official components.
  - **BottomSheet:** stays a component for action menus and confirmations on phones.
- **Why:**
  - Portfolio sites commonly open the burger as a full-screen menu (Awwwards' "fullscreen menu" examples, Apple). For four links it reads calmer and more editorial than a sheet, and leaves room for larger type later.
  - A bottom sheet is a partial, draggable panel over a scrim that keeps the page in view. A full-page menu has no handle, scrim or drag, so it's a different component, not a BottomSheet variant.
  - A modal dialog suits a menu that covers the page: focus stays inside and the page behind is inert. The W3C disclosure pattern fits menus that only push content down.
- **For Claude Code:**
  - Build NavBarMenu with React Aria `Modal` + `Dialog` (aria-label "Menu") around `<nav aria-label="Main">`, in `z-overlay` with the bar shown above it and no scrim.
  - The menu button toggles `aria-expanded`, switches its aria-label between "Open menu" and "Close menu", and shows x while open.
  - Focus goes to the first link and stays inside. Esc, the close button and choosing a link close it, and focus returns to the menu button. The page behind is inert and doesn't scroll, and the menu closes at lg.
  - Motion: fade in at `duration-moderate` `ease-enter`, out at `duration-fast` `ease-exit`. Reduced motion keeps the fade.
  - Stories: closed, open on a phone (390), open on a tablet (768).

## 047 · NavBar
- **Parts:** `NavBar` takes `logo`, `logoHref`, `homeLabel`, `children` (the NavBarItems), `languageLabel` and `languageMenu`, `utilities`, `actions`, `compactActions`, `skipLabel`, `skipHref`, `navLabel` and `isScrolled` (Figma's `scrolled`). One component: from lg it shows the links and actions, below lg it shows `compactActions` (CSS only, `h-14 lg:h-16`). The compact menu is NavBarMenu (decision 046, see 048).
- **Look:** `Surface/Blur Strong` with `blur-bar`, sticky at the top, `z-sticky`. The `Border/Neutral/Subtle` bottom line is drawn by `::after`, so it never moves anything. By default it follows the scroll position; `isScrolled` forces it. The container is `container-page` wide, centred, with the Layout margin as side padding (so the logo lines up with the page content) and a `space-8` gap from lg. Links are `space-2` apart (decision 037); the actions are `space-3` apart, with a 24px vertical Divider that the NavBar adds between the utilities and `actions`.
- **Accessibility:** `<header>` with `<nav aria-label="Main">`, a “Skip to content” link first (it shows on focus), a Logo link named “Home”, and `aria-current="page"` on the current NavBarItem.
- **LanguageButton (decision 045):** the language Button is a NavBar-internal `LanguageButton`, built from React Aria's `Button` and Button's own style map (`buttonLook`, exported from `Button.tsx` but not from the package index) with a `mdTight` size that is `px-2` where md is `px-4`. Button stays closed: no `className` prop and no public size or variant. Height (40px), radius, gap, touch target and focus ring are Button's. The exception is written in the NavBar docs. The NavBar wraps it in `MenuTrigger`, with the Menu passed as `languageMenu`.
- **NavBarItem (decision 044):** sm `px-2`, md `px-3`; the `iconAfter` chevron is `icon-neutral-subtle`, or `icon-neutral-default` when selected.
- **Tests:** sticky, z-index, blur, scrolled line, container width and margins, gaps, skip link and Tab order, the BottomSheet menu below lg, and the LanguageButton's padding, height, touch target, focus ring and Menu, in Light and Dark where it applies.

## 048 · NavBarMenu
- **Parts:** `NavBarMenu` is internal to the NavBar (not exported). The NavBar takes `menu` (the MenuItems lg, a Divider, then the language link), `menuSelectedKey` (the current page, checked), `menuActions` (the main Button, a primary lg at full width), `isMenuOpen`, `defaultMenuOpen`, `onMenuOpenChange` (Figma's design-only `menuOpen`) and `openMenuLabel` and `closeMenuLabel`. Without `menu` there is no menu button. `compactActions` is now only what sits before the menu button (the theme IconButton). The BottomSheet is no longer part of the NavBar.
- **Build:** React Aria `DialogTrigger` (controlled) with the menu IconButton, and `ModalOverlay` and `Modal` around `Dialog` (`aria-label="Menu"`) and `<nav aria-label="Main">` with a Menu at size lg (`selectionMode="single"`, so the current page is checked). The overlay is `fixed`, `top-14` to the screen edges, Surface/Base, `z-overlay`, no scrim. Padding is the Layout margin at the sides (`px-4 md:px-8`), `space-6` on top and `space-8` below; the actions are pinned to the bottom with `mt-auto`. It fades in at `duration-moderate` with `ease-enter` and out at `duration-fast` with `ease-exit`; there is no slide, so reduced motion keeps the same fade.
- **The bar stays on top:** the menu starts below the bar, so nothing covers it. React Aria hides everything outside a modal, so while the menu is open the header carries `data-react-aria-top-layer`, which React Aria leaves alone. The page content is still inert and does not scroll, and Tab stays inside the menu. The overlay is not dismissable by pressing outside (a press on the menu button would close and reopen it), so the menu button, Esc, and choosing a link close it. Focus returns to the menu button. At lg it closes (`useFromLg` reads `--breakpoint-lg`).
- **Workarounds:** React Aria renders neither `aria-current` nor `hreflang` on a link item, so NavBarMenu sets `aria-current="page"` on the checked link, and `hreflang` and `lang` from MenuItem's `hrefLang`, after it opens. MenuItem gains `hrefLang`.
- **Stories:** `Playground` (closed), `MenuOpenPhone` (390) and `MenuOpenTablet` (768, side padding 32).
- **Tests:** geometry against the Figma NavBarMenu (items 48px, Divider, `space-2` gaps, margins 16 and 32, bottom padding, Button pinned), fade duration, z-index, inert page and scroll lock, focus, Tab trap, Esc, close button, choosing a link and closing at lg, on phone and tablet.

## 049 · Slide-up motion for BottomSheet and NavBarMenu, and a docs audit
- **Motion (asked for by the owner):** the BottomSheet, and so the Dialog on phones, and the NavBarMenu now slide up from below the screen as they fade in (`duration-moderate`, `ease-enter`), and slide back down as they fade out (`duration-fast`, `ease-exit`). The movement is a `translate-y-full` on React Aria's `Modal` through `data-entering` and `data-exiting`, behind `motion-safe:`, so reduced motion keeps only the fade. `translate-y-full` is a percentage of the panel's own height, not a size, so it needs no token. The centred Dialog on tablet and desktop still only fades. This replaces “fade only” in decisions 043 and 046.
- **Figma still says no slide:** the NavBarMenu description in Figma says “no slide”, and the BottomSheet description does not mention a slide. They should be updated to match; this code is ahead of Figma until then. CLAUDE.md is updated.
- **Docs audit:** every docs page is now checked in Light and Dark for 16/24 body text, the theme switcher, axe and a description on every row of the props table. The fixes: the body text rule had slipped back to 20px; the Introduction, which has no story, never received `[data-theme]` (a `ThemedDocsContainer` now follows the theme switcher on every docs page); story buttons were inheriting the colour meant for Storybook's own preview toolbar; and the props table's values, True and False labels, “MDN” links and “Show more” had too little contrast in Dark. The NavBar's props are in its table now (without controls), and the short or missing prop descriptions were written.


## 050 · Figma matches the slide-up motion (decision 049)
- **Decision:** Figma now describes the motion the code has.
  - **NavBarMenu and BottomSheet:** they slide up from below the screen as they fade in (`duration-moderate`, `ease-enter`) and slide back down as they fade out (`duration-fast`, `ease-exit`). Reduced motion keeps only the fade.
  - **Dialog and ModalOverlay:** they fade at `duration-moderate` both ways, with no movement.
  - **NavBarMenu's description** now gives NavBar's code props (`menu`, `menuSelectedKey`, `menuActions`, `isMenuOpen`, `defaultMenuOpen`, `onMenuOpenChange`, `openMenuLabel` and `closeMenuLabel`). It also says that pressing outside doesn't close the menu.
  - **NavBar's Properties table** now maps `scrolled` to `isScrolled` and `menuOpen` to `isMenuOpen`.
  - **Foundations Motion page:** the duration table, the component map (Dialog and BottomSheet rows, a new NavBarMenu row), the reduced motion note, ease-enter, and the duration variable descriptions all follow the code. `duration-slow` is now for Carousel and page transitions, and `duration-slower` for expressive moments only.
- **Still open:** the Motion rules say closing is one step faster than opening, but the Dialog and its scrim close at `duration-moderate`, the same as they open. Either the Dialog fades out at `duration-fast`, like the sheet, or the rule allows it. The owner decides; until then Figma documents what the code does.

## 051 · Input, and shorter props tables
- **Props tables:** each docs props table lists what a developer needs: the Figma properties and the few React Aria props that matter (`isDisabled`, `onPress`, `href`, `value`, `onChange`, `type`…). The press, hover, focus and key events, `aria-*` attributes, form attributes and the like that a component inherits from React Aria still work but are left out (`hideProps` and `buttonNoise` in `utils/docsProps.ts`, used in the stories' `argTypes`). Button went from 40 rows to 9, CloseButton from 35 to 4, NavBarItem from 37 to 6, IconButton from 24 to 11. New components do the same.
- **Input:** `size` (md | lg), `validation` (none | error), `label`, `hideLabel` (Figma's `showLabel`, turned round), `placeholder`, `description` (the message in error), `optional`, `iconBefore`, `clearable`, `isDisabled`, `isReadOnly`, plus `value`, `defaultValue`, `onChange`, `type`, `name`, `autoComplete` and `isRequired`. Built on React Aria's `TextField`, or `SearchField` when `clearable` (so a clearable Input has the `searchbox` role, Esc clears it and focus returns to it after clearing, as CLAUDE.md says for a search box).
- **Look:** the box is a React Aria `Group` (hover, focus-within, invalid and disabled come from its data attributes), 40px (md, `radius-md`) or 48px (lg, `radius-lg`), `space-3` sides, `space-2` gap, with the 1px border drawn inside by `::before`. The text is `field/md-regular` for md and `body/md-regular` for lg. Read-only is `Background/Neutral/Subtle`. Error adds a 20px `CircleAlert` StatusIcon (`Icon/Danger/Default`, decorative) before the clear button, and the focus ring moves 2px outside. The field styles are in `Input/field.ts`, shared with Select and Autocomplete.
- **Read-only look:** Figma has no read-only hover, so read-only keeps its fill on hover. The icon colours (`icon-neutral-subtle`, disabled `icon-neutral-disabled`) were not set in Figma for the field's IconBefore (it is hidden in every variant), so they follow the other field icons.
- **Tests:** sizes, radius, padding, border and fill per state in Light and Dark, the 16px phone text, the label, description and placeholder, focus ring, error, disabled, read-only, clearing, Esc, typing and the hidden label.

## 052 · Checkbox, Radio and Switch
- **Shared look:** the three share `Choice/choice.ts` (not exported): a row of control and content with a `space-2` gap, a control cell as tall as the label's first line (24px md, 20px sm), the label and description text styles, and the group layout. Hover, focus and the filled, error and disabled looks come from `data-*` attributes set on the box, circle or track from React Aria's render props.
- **Checkbox:** `variant` (default | highlight), `size` (sm | md), `validation` (none | error), `label`, `hideLabel`, `description`, `isSelected`, `defaultSelected`, `onChange`, `isIndeterminate`, `isDisabled`. A 20px (md) or 16px (sm) box with `radius-xs`, 1px `Border/Neutral/Strong` on `Background/Neutral/Base`. Filled: `Background/Neutral/Strong` and an `Icon/Neutral/Inverse` Lucide check or minus the size of the box; highlight and error fills use `Icon/Neutral/On Solid`. Figma sets the checkbox mark colours only in the Radio variants, so the Checkbox mark follows them.
- **Radio and RadioGroup:** the same, with a `radius-full` circle and an 8px dot at both sizes. The dot and the Switch knob are circles drawn in `currentColor`, because their colours are Icon tokens and there is no `bg-icon-*` class.
- **Switch:** `variant`, `size`, `label`, `hideLabel`, `description`, `isSelected`, `defaultSelected`, `onChange`, `isDisabled`. A 36 × 20px (md) or 28 × 16px (sm) track; the handle is as tall as the track and moves 16px (md) or 12px (sm) with `duration-fast` `ease-standard` under `motion-safe:`. No error state, as in Figma.
- **Groups:** `CheckboxGroup` and `RadioGroup` take `label`, `optional`, `description`, `orientation`, `size`, `variant` and `validation` and pass size and variant down. React Aria's `Checkbox`, `Radio` and `Switch` have no description slot, so the description is linked to the input with `aria-describedby`.
- **Focus ring:** on the box, circle or track, never the label: on the edge when empty or off, 2px outside when filled, on or in error.
- **Docs:** props tables list the Figma properties and the React Aria props that matter; the Radio page documents `RadioGroup` with `Radio` as a subcomponent.
- **Tests:** geometry, fills, borders, marks, text, hover, focus ring, error, disabled, sizes, group gaps and passing size down, label click, Space, arrow keys and the hidden label, in Light and Dark.

## 053 · SegmentedControl
- **API:** `SegmentedControl` takes `size` (sm | md), `value`, `defaultValue`, `onChange`, `isDisabled`, a required `aria-label` and `children`; `SegmentedControlItem` takes `id`, `label`, `iconBefore`, `hideLabel` (Figma's design-only `iconOnly`: a square, icon-only item whose label stays as the `aria-label`) and `isDisabled`. `value`, `defaultValue` and `onChange` use the item `id` (a single key) instead of React Aria's key sets. The control gives its size to the items by context.
- **Built on** React Aria's `ToggleButtonGroup` (`selectionMode="single"`, `disallowEmptySelection`), a `radiogroup` of `radio` buttons.
- **Look:** track `Background/Neutral/Subtlest`, `space-1` padding; sm 32px `radius-sm`, md 40px `radius-md`. Items sm 24px `radius-xs` `body/xs/xs-semibold` 16px icon, md 32px `radius-sm` `body/sm/sm-semibold` 20px icon. Selected: `Surface/Overlay`, 1px `Border/Neutral/Subtle` drawn inside by `::before`, `shadow-xs`. Selected and disabled: `Background/Neutral/Disabled`, no border or shadow. The focus ring is on the item's edge.
- **Icon colours** are not set in Figma (the icon is an instance swap), so they follow the text: `Icon/Neutral/Subtle`, `Icon/Neutral/Default` when hovered or selected, `Icon/Neutral/Disabled` when disabled.
- **Tests:** track and item geometry, colours, shadow and border per state in Light and Dark, icons, icon-only squares, hover, focus ring, disabled, click, arrow keys, Space and Enter.

## 054 · Input types and a show/hide button for passwords
- **Decision:**
  - **`type` stays code only:** text, email, tel, url, password or search. It changes behaviour, not the look: the phone keyboard, autofill and the browser's own checks. Figma documents it in Input's description, in a code-only Properties row and in a new **Types** section (with the `autoComplete` to pair, what to set up in Figma, examples and code).
  - **New Input property `revealable` (boolean, off by default):** a RevealButton at the end of the field.
    - It's an IconButton sm, tertiary, circle, `selected=false`.
    - It shows `eye` while the password is hidden and `eye-off` while it's shown.
    - It uses IconButton's disabled state in disabled fields.
    - The field stays 40px (md) or 48px (lg).
  - **Search** stays an Input with `iconBefore` (search) and `clearable`, built on React Aria's SearchField.
- **Why:**
  - Email, tel and url Inputs look the same as text, so variants would only copy the design.
  - Password is the one type that needs something more: a show/hide control, so people can check what they typed.
  - IconButton sm is the smallest existing icon button. A toggle that relabels itself is clearer than `aria-pressed` on a password field.
- **For Claude Code:**
  - In the Input stories, give `type` a select control with the six options (default `text`), so the props table shows a dropdown instead of a JSON editor.
  - Add `revealable`: a `<button type="button">` (IconButton sm tertiary circle) whose aria-label switches between "Show password" and "Hide password" (both props, for translation). It switches the input between `type="password"` and `type="text"`, keeps focus on the button, and is disabled with the field.
  - Pass `autoComplete` through.
  - Add stories for each type, matching the Figma Types section: search, password hidden and shown, and email with `iconBefore` (Mail).
  - Check the other components for props shown as JSON editors.
- **Built:** `type` is narrowed to the six values, so Storybook shows a select. `revealable` is an IconButton (sm, tertiary, circle) at the end of the field, with `showPasswordLabel` and `hidePasswordLabel` props. It is ignored together with `clearable`, which uses SearchField's own button. The Types stories are Type: search, password, password shown and email. A check fails if any component story has a JSON editor control.

## 055 · Select and Autocomplete
- **Select is two React Aria patterns behind one component** (chosen by the owner, because Figma wants typing and filtering as well as `isMulti`, and React Aria has no single component for both): a single Select is a `ComboBox` (typing filters the list, role `combobox`, the arrow keys then Enter pick, Esc closes then clears), and `isMulti` is a `Select` with several choices (the field is one button, so the choices are display-only neutral Tags; Backspace removes the last one, choosing again in the list removes any, and it does not filter as you type).
- **Select props:** `size` (sm | md | lg), `validation`, `label`, `hideLabel`, `placeholder`, `description`, `optional`, `iconBefore`, `clearable`, `isLoading`, `isDisabled`, `isMulti`, and `value`, `defaultValue`, `onChange` that use the item `id` (an array with `isMulti`). The options are `MenuItem`s with an `id`.
- **Field and list:** the field is built like Input (`Input/field.ts`); a multi-select field has a minimum height and grows with its Tags. No StatusIcon in error, so the chevron and Tags keep the end of the field. The chevron turns up while open. The list is a Menu look on a `ListBox` in a popover as wide as the field (`popover-trigger-width`, from React Aria's `--trigger-width`), 4px below it, with a `MenuMessage` when empty or loading. Clear and the Spinner sit before the chevron.
- **MenuItem in a list:** `MenuKindContext` tells MenuItem whether it is in a `Menu` or a `ListBox`, and it renders `MenuItem` or `ListBoxItem` to match, with the same look. Until MenuItem's `checkbox` and `radio` modes are built, a multi-select's options use the `check` look.
- **Autocomplete** follows CLAUDE.md: React Aria's `Autocomplete` with a `SearchField` and a Menu in a non-modal popover. The text is the value (`value`, `defaultValue`, `onChange`; `onSelect` gets the picked `id`). The search icon and Clear are on by default (`iconBefore={null}`, `clearable={false}`); it keeps Input's StatusIcon in error and has no chevron. Typing opens the suggestions, filtered by "contains", with the matching part of each label semibold (`MenuHighlightContext`); focusing alone opens nothing. Esc closes the suggestions first and only a second Esc clears the text.
- **Known gaps:** the list has no maximum height token, so a long list is limited by the space React Aria finds, and the popover has no safe-area handling on phones. Select's `opened` Figma state has no focus ring, but a keyboard-opened list still shows the ring. Typing in the multi-select field is not supported.
- **Tests:** field geometry, colours and states in Light and Dark, the chevron, icons, placeholder, value, error, disabled and loading, the list's size, position and look, filtering, picking, empty and loading messages, Clear, Tags, Backspace and the multi list for Select; and the default icon, Clear, StatusIcon, suggestions, highlight, Esc, picking and keeping your own text for Autocomplete.

## 056 · NavBar showDivider, a 32px Divider and a working ThemeButton
- **Decision:**
  - **`showDivider`:** NavBar has a new boolean property (default true) that shows or hides the vertical Divider between the utilities and the main Button, from lg.
  - **Divider size:** the Divider is now 32px tall (`size-lg`, `h-8`), not 24px.
  - **Utilities:** in Figma, the LanguageButton and ThemeButton sit in a Utilities group, `space-2` apart.
  - **ThemeButton:** it switches between Light and Dark.
    - It shows `moon` in Light, labelled "Switch to dark theme", and `sun` in Dark, labelled "Switch to light theme".
    - It sets `data-theme` on `<html>`.
    - On a first visit the theme follows `prefers-color-scheme`; after a press the choice is remembered in `localStorage`.
  - **Docs:** NavBar's description and Properties table (new `showDivider` row, ThemeButton in the Button row) say so.
- **Why:**
  - The Divider now matches the height of the buttons' content. It's optional so the bar can read lighter, or do without it when there's no main Button.
  - The theme IconButton in the stories had no action, so pressing it did nothing.
- **For Claude Code:**
  - Add `showDivider` to NavBar (default true) and make the Divider `h-8`.
  - Add a small, exported theme helper (for example `useTheme`, or a `ThemeButton` built on IconButton) that reads and sets `data-theme` on `<html>`, follows `prefers-color-scheme` until the visitor chooses, stores the choice, and swaps the icon (Moon or Sun) and the label (both labels as props, for translation).
  - In Storybook, wire the NavBar stories' ThemeButton to the toolbar theme (Storybook's theme global, through `useGlobals`), so pressing it switches Light and Dark and the toolbar stays in step.
- **Built:** `showDivider` (default true) and an `h-8` Divider wrapper in NavBar. `ThemeButton` (an IconButton, tertiary circle, moon in Light and sun in Dark) and `useTheme()` are exported from `@studio/ui`. `useTheme` reads `<html data-theme>`, so every button stays in step; it applies the stored choice or `prefers-color-scheme` on mount, follows the system until the visitor chooses, and stores the choice under `theme`. Both labels are props. In Storybook a `ToolbarThemeProvider` decorator reads the `theme` global with `useGlobals` (Storybook's hooks only work in decorators, so it hands the value down in a context), and the stories pass `theme` and `onThemeChange` to the button.

## 057 · Tooltip text uses Text/Neutral/Inverse
- **Decision:** the Tooltip label uses `Text/Neutral/Inverse`, not `Text/Neutral/On Solid`.
- **Why:** the Tooltip's background is `Background/Neutral/Strong`, which is dark in Light and near-white (Neutral Light 25) in Dark.
  - `On Solid` stays light in both modes, because it's meant for coloured fills. On the Tooltip it gave near-white text on a near-white bubble in Dark.
  - `Inverse` flips with the background, as on the primary Button.
  - An audit of every component found no other text or icon using `On Solid` on `Background/Neutral/Strong`.
- **Docs:** the Tooltip description, and the `On Solid` descriptions in Foundations ("never on Background/Neutral/Strong") now say so.
- **For Claude Code:** change the Tooltip label to `text-neutral-inverse`. Add a check that compares the Tooltip's text against its background in both modes (at least 4.5:1), and search for any other `-on-solid` text or icon on `bg-neutral-strong`.
- **Built:** Tooltip uses `text-neutral-inverse`. `components:check` compares its text with its background in Light and Dark (at least 4.5:1) and scans the component sources for any class string that sets `bg-neutral-strong` with an `-on-solid` colour. It found none (Switch's knob and the Choice marks use On Solid on Highlight and Danger fills only). The token export is refreshed for the two On Solid descriptions.

## 058 · Required and optional fields
- **Decision:**
  - **Marking:** required fields aren't marked. `optional` shows "(optional)" after the label, as Input, Select, Autocomplete, CheckboxGroup and RadioGroup already do.
  - **No error at rest:** a required field shows no error just for being required: not on page load, not on first focus, and not when someone tabs past it empty.
  - **After a failed submit:** the field shows `validation="error"` with a description that says what to do ("Enter your email address", "Select a project type"), never "This field is required". The error clears as soon as the value is valid.
  - **Fields outside a form** (search, filters) are neither required nor marked.
  - **Figma:** a new "Required and optional" section on the Input page (rules, three examples and code), and a pointer to it in all five descriptions.
- **Why:**
  - Most fields in a form are required, so marking the exception is quieter and clearer than asterisks (as GOV.UK does).
  - Showing errors before people have finished punishes them early. Clearing errors straight away rewards them as soon as they fix the problem.
- **For Claude Code:**
  - Give all five components both `isRequired` and `optional`. `isRequired` adds `aria-required` and validates on submit through React Aria's form validation (`validationBehavior="native"`, inside a React Aria `Form`). `optional` only adds the label.
  - Warn in development when both are set.
  - Show the error through the existing `validation` and `description` styling, and clear it when the value becomes valid.
  - Add a "Form" story: a short form (name, email, phone optional, a Select and a RadioGroup) with a submit Button, so the empty-field errors and their messages can be tested by keyboard and screen reader. Focus moves to the first field with an error.
- **Built:**
  - **Props:** Input, Select, Autocomplete, CheckboxGroup and RadioGroup take `isRequired`, `optional` and a new `errorMessage`, the text shown in place of the description while the field is in error. `useFieldRules` warns in development when `isRequired` and `optional` are both set, or when `isRequired` has no `errorMessage`.
  - **Validation:** every field uses `validationBehavior="native"`. The error comes from React Aria's render props and the `validation="error"` prop still forces it. Native validation re-checks a text field on the `change` event (on blur), so `useClearWhenValid` fires it while people type, and a Select re-checks after an option is picked. That is how an error clears as soon as the value is valid.
  - **Form:** `Form` is re-exported from `@studio/ui` (React Aria's). The Input stories have the "Form" story. Select, Autocomplete and CheckboxGroup have a Required story each, for the checks.
  - **Select Tags:** every Tag in a multi-select is removable. They are a TagGroup with `onRemove`, so each shows its ✕, Tab moves to them, Delete removes the focused one, and removing the last returns focus to the field. The trigger button holds the placeholder and the chosen values for screen readers; the list anchors to the whole field. A check fails if a component renders a Tag without `onRemove`.

## 059 · Menus open 8px below their trigger
- **Decision:**
  - Menus open **8px (`space-2`)** below their trigger, not 4px. That covers the Select and Autocomplete lists and action menus opened from a Button, IconButton or NavBarItem.
  - The FocusRing halo stays 4px.
  - **Figma:** the Menu, Select and Autocomplete descriptions, the Select and Autocomplete usage captions, and every field-and-Menu example (Select, Autocomplete, Menu's "opened") now use `space-2`.
- **Why:**
  - With a 4px gap, the 4px halo filled the space between a focused field and its Menu. An error ring, which sits 2px outside, reached into the Menu.
  - A 2px halo was compared on the Drafts page ("FocusRing Halo · 4px vs 2px"). It still touched the Menu in error and made focus look fainter everywhere, and it wouldn't change accessibility, because the 1px line carries the contrast.
  - 8px matches the Tooltip's offset and React Aria's default Popover offset.
- **For Claude Code:** set the Popover `offset` to 8 in Menu (`popoverOffset`), Select (`parts.tsx`) and Autocomplete, or simply use React Aria's default. Update the code comments and the docs that say 4px (Menu and Autocomplete stories), and the geometry checks.

## 060 · MenuItem check is optional (showCheck, off by default)
- **Decision:**
  - MenuItem has a new boolean property, `showCheck` (default false), that shows the trailing check in `selection=check` items.
  - When it's off, a selected item is marked by `Background/Highlight/Subtle` and the semibold label, and unselected items no longer keep space for a check.
  - When it's on, the check shows on the selected item and unselected items keep its space, as before.
  - Every existing instance now follows the default, so Select examples and NavBarMenu show no check.
  - The MenuItem, NavBarMenu and Select docs say so.
- **Why:** the fill and the weight already mark the choice, so the check repeated it. Leaving it out reads calmer, and it stays available for long lists or where the fill is hard to see.
- **Still open:** a disabled, selected check item has no fill and a regular label, so with `showCheck` off it looks the same as an unselected one. Either keep the check for disabled selected items, or give them the semibold label. The owner decides.
- **For Claude Code:**
  - Add `showCheck` to MenuItem (default false) and pass it through Menu, Select's options and NavBarMenu, all off by default.
  - With it off, render no check and reserve no space. With it on, render the check for the selected item and keep the space for the rest.
  - `aria-selected` and `aria-current` are unchanged.
  - Update the stories, with one showing `showCheck` on, and the geometry checks.

## 061 · 4px between MenuItems in a Menu
- **Decision:**
  - MenuItems in a Menu sit 4px apart (`space-1`), set on the Menu's `children` slot in all three sizes. The padding stays 8px.
  - Every Menu instance (Select, Autocomplete, the language Menu, the examples) follows it.
  - The Menu set keeps its 24px bottom inset.
  - The Menu and MenuItem descriptions, the Menu Properties note and the MenuItem doc block say so.
- **Why:** with no gap, the hover fill of one item touched the selected fill of the next, and they read as one block.
- **Not yet:** BottomSheet's menu variant still has no gap between its MenuItems. NavBarMenu already uses `space-2`.
- **For Claude Code:** add `gap-1` (`space-1`) between items in Menu and in Select's and Autocomplete's lists. Section headers and Dividers sit in the same flow. Update the geometry checks (item positions, list heights).

## 062 · Disabled selected MenuItems keep the semibold label
- **Decision:** a disabled, selected `selection=check` MenuItem keeps the semibold label (`field/md-semibold` for sm and md, `body/md/md-semibold` for lg) in the disabled colour, with no fill. This settles the open point in decision 060.
- **Why:** with `showCheck` off by default, a disabled selected item would otherwise look the same as an unselected one. The weight marks the choice quietly, without bringing the check back.
- **For Claude Code:** in MenuItem, a selected item uses the semibold text style whether or not it's disabled. Only the fill drops when it's disabled. Add a story and a check for it.

## 063 · Multi-select Select uses checkbox MenuItems
- **Decision:**
  - A Select with `isMulti` lists its options as MenuItems with `selection=checkbox`: a leading Checkbox, checked for each chosen option, with no selected fill and a regular label. The checkbox carries the state.
  - The Menu stays open while people pick, and each choice shows as a neutral Tag in the field.
  - Single-choice Selects keep `selection=check`: fill and semibold label, with `showCheck` optional.
  - **Figma:** the MenuItem checkbox variants already look like this. The Select description now says so, and the Select page has a new "isMulti, opened" example.
- **Why:** checkboxes are the familiar signal for "pick several", and they show each option's state clearly. A fill and weight would suggest only one choice.
- **For Claude Code:**
  - This is MenuItem's `checkbox` mode from the build order. In a Select with `isMulti`, render the options with `selection="checkbox"`: React Aria `ListBox` with `selectionMode="multiple"`, and each item showing a Checkbox (sm, or md in lg items) that reflects `isSelected`, with no fill and the regular text style.
  - The Checkbox is decorative (`aria-hidden`), because `aria-selected` on the option carries the state.
  - Keep the list open after each pick, keep Backspace removing the last Tag, and add a story and checks for it.

## 064 · Slots never clip
- **Decision:** every slot in Components has Clip content off, like doc frames and component sets. This covers ModalOverlay's `children` (both placements), Dialog's `children` (sm, md, lg), BottomSheet's `children` (dialog variant) and the instances on the Dialog and BottomSheet pages. Drafts are left as they are.
- **Why:** a clipping slot hid the Dialog's and BottomSheet's shadow inside ModalOverlay, and would cut the FocusRing halo of a field placed at the edge of a Dialog body.
- **Code:** nothing to change. Dialog has no `overflow`. BottomSheet scrolls with `overflow-y-auto` on the panel itself, which doesn't clip the panel's own shadow, and its `space-4` side padding is wider than the 6px outside FocusRing.

## 065 · Scrim blur, a denser NavBar, page-grey frost in Dark, reduced transparency
- **Decision:**
  1. **Scrim blur.** ModalOverlay (both placements, so every Dialog and BottomSheet) gets a light background blur on top of its dim: new primitive `Blur/blur-xs` = 4 in Figma (`--blur-xs`, CSS 2px) and new effect styles `blur/light/scrim` and `blur/dark/scrim` (blur only, no shadow). `Surface/Scrim` doesn't change (Black 40% Light, 64% Dark): the dim does the job on its own.
  2. **NavBar at 92%.** `Surface/Blur Strong` goes from 80% to 92%, so a large headline scrolling under the bar stays a faint tint instead of grey smudges. New primitive `Color/Alpha/White/92` for Light. The bar's blur (`blur-lg`, 40 / 20px) stays. Only the NavBar uses this token in Components.
  3. **Page-grey frost in Dark.** In Dark, frosted fills were pure black, so the bar read as a black stripe over the dark grey page. New primitives `Color/Alpha/Neutral Dark/64` and `/92` (Neutral/Dark/0, `#131216`, at 64% and 92%) now back `Surface/Blur` and `Surface/Blur Strong` in Dark. Text/Neutral/Default stays AA over any content (4.6:1 at 64% even over white, 12.4:1 at 92%).
  4. **Reduced transparency.** Under `prefers-reduced-transparency: reduce`, every backdrop blur turns off; `Surface/Blur` and `Surface/Blur Strong` become `Surface/Base`; the scrim keeps its dim; Blur Subtle and Blur On Solid keep their fill (decorative only).
- **Why:** references compared on 3 December 2026. Apple and Linear use a 20px CSS blur on bars at 80%, tinted with their page colour in Dark (Apple uses 92% as its no-blur fallback). Material 3 (32% scrim) and Fluent (Smoke) don't blur scrims; Android 12's "blur behind" and shadcn/ui (black 10% plus a 4px blur) do, with a lighter dim. Keeping our full dim with a 2px blur is the safer combination. `prefers-reduced-transparency` works in Chrome and Edge only, so nothing may depend on the blur.
- **Figma:** tokens, styles and descriptions in Foundations (Primitives: Colour and Effects; Semantic: Surface and Blur tables, developer notes). Components: ModalOverlay carries `blur/light/scrim`; ModalOverlay, Dialog, BottomSheet and NavBar descriptions updated. Apple's `saturate(180%)` is left out on purpose: Figma's background blur has no saturation, so code would drift from Figma.
- **For Claude Code:** regenerate tokens (`pnpm tokens`): `--blur-xs`, `--color-alpha-white-92`, `--color-alpha-neutral-dark-64` and `-92`, the new `Surface/Blur` (Dark) and `Surface/Blur Strong` values, and a `blur-scrim` utility. Add `blur-scrim` to Overlay's scrim. Add the reduced-transparency rule in the generated theme (blur utilities to `none`; `--color-surface-blur` and `--color-surface-blur-strong` to `var(--color-surface-base)`). Never animate the blur radius. Update the stories, the token README and the checks.

## 066 · Two settled points from the library review
- **Decision:**
  1. **BottomSheet's menu keeps no gap between its MenuItems.** The 4px gap (decision 061) is for the Menu only, and so for the Select and Autocomplete lists, which are Menus. This closes the "Not yet" in decision 061.
  2. **The Spinner keeps turning under `prefers-reduced-motion`.** A turning loader is the only sign that something is loading, so it isn't decorative movement. CLAUDE.md now says so.
- **Why:** both were left open in the readiness review (`docs/readiness.md`). The owner settled them on 3 December 2026.
- **For Claude Code:** nothing to change in code. The Spinner docs already say it keeps turning.

## 067 · Borders never take layout space
- **Decision:** every bordered frame in Components (fields, Menu, Dialog, Tag, secondary Button and IconButton, SegmentedControlItem, Checkbox, Radio, Switch, the scrolled NavBar's bottom line) has its stroke inside with "Include strokes in layout" off. Padding is measured from the outer edge, in Figma and in code.
- **Why:** Claude Code measured field text and icons 12px from the edge in code and 13px in Figma. Figma had the setting on everywhere, against the docs standard ("strokes drawn inside and not included in the layout") and decisions that already measure padding from the outer edge (Menu, the fields, SegmentedControl). It also took hug-height pieces off the 4px grid.
- **Figma (done):** the setting is off in all 2,882 bordered frames inside main components (Drafts left as they are).
  - Fields: content starts at `space-3` (12px), as in code.
  - Menu: sm, md and lg are now 156, 188 and 220px tall. Dialog: md and lg 200, sm 224. Their sets keep 24px insets.
  - Secondary Buttons and the Tag are 2px narrower.
  - The docs standard now names the setting.
- **For Claude Code:** `field.ts` stays as it is. The secondary Button, secondary IconButton and Tag still use a layout `border`: draw it inside with `::before` (inset 0, matching radius), as `field.ts` and Menu do, keeping the hover, pressed and disabled colours. Update `components:check`.

## 068 · Reduced transparency lives in the generated theme
- **Decision:**
  1. The `prefers-reduced-transparency: reduce` rules of decision 065 are generated by `scripts/tokens/theme.mjs`, not written per component: each `blur-*` utility carries its own nested media query that sets `backdrop-filter` and `-webkit-backdrop-filter` to `none`, and one block overrides `--color-surface-blur` and `--color-surface-blur-strong` with `var(--color-surface-base)` in both themes. Components need nothing extra.
  2. The Overlay fades with `opacity` only. The blur radius is never animated.
  3. NavBarMenu keeps no scrim and no blur. The NavBar needed no code change: `bg-blur-strong` and `blur-bar` pick up the new values.
  4. `components:check` emulates the setting through a Chromium DevTools session (`Emulation.setEmulatedMedia`), because Playwright's `emulateMedia` doesn't support `reducedTransparency` here.
- **Why:** one place to change, and every future frosted surface is covered. Browsers without `backdrop-filter` just show the fill, which stays readable on its own.
- **Figma:** nothing to change.

## 069 · Icon names follow current Lucide
- **Decision:** the Icons library uses Lucide's current names. Code imports the matching lucide-react components and doesn't add duplicates under old names.
  - `trash-2` is a deprecated alias of `trash` in Lucide (the current `trash` has the two inner lines). The library's `trash` is that drawing, so code uses `Trash` instead of `Trash2`.
  - `circle-alert` is an alias of `circle-exclamation-point`. The library has `circle-exclamation-point`, so code uses `CircleExclamationPoint` instead of `CircleAlert` (Input, Autocomplete, Select StatusIcons).
  - New in the library (3 December 2026): `list` and `layout-grid` (Data group) and `monitor` (Devices and time). They're built like the others: 24px, outlined 2px stroke, `Icon/Neutral/Default`, and added to the Icon wrapper's swap list.
- **Why:** checked against the Lucide repository (17 November 2026). Adding `trash-2` or `circle-alert` would have put the same drawing in the library twice.
- **For Claude Code:** swap `Trash2` → `Trash` (stories) and `CircleAlert` → `CircleExclamationPoint` (components, stories, docs and checks). If the installed lucide-react doesn't export those names yet, update it within the current major and say so.

## 070 · The Introduction page is built from the repo
- **Decision:**
  1. `Introduction.mdx` only renders `IntroductionPage.tsx`, so the page is typed, linted and tested like code. Docs only, not exported from `@studio/ui`.
  2. The hero numbers are worked out at build time: tokens from the exported variables (Primitive + Semantic + Layout), components from the component story files. Themes (2) and breakpoints (3) are fixed by the system.
  3. Links that look like Buttons are React Aria `Link`s (a real `<a>`) wearing Button's own classes from `buttonLook`. No new Button variant or public size was added.
  4. The lede is one `heading-lg-semibold` paragraph in `Text/Neutral/Subtle`, in a `max-w-md` (560px) container so it breaks lines by layout. Cards that aren't links (How it's made, Built to be reused) have no hover fill, so they don't look clickable. The e-mail address under the final box is a `link-sm-semibold` link, like every inline link.
  5. The vertical Dividers between the stats show from md; on phones the stats just wrap.
  6. `components:check` tests the page: stats equal the repo, one card per component story each leading to a docs page, external links (new tab, `noopener noreferrer`, hidden "(opens in a new tab)"), relative internal links with `target="_top"`, Tab order with the FocusRing, and no sideways scroll at 390 and 768px.
- **Why:** a first page full of numbers and claims must not drift from the code.
- **Figma:** nothing to change.

## 071 · Quick checks while working, the full run before a push
- **Decision:**
  1. `pnpm check:quick` runs only what the changed files can affect (see CLAUDE.md, "Checks"). `components:check` takes `--only=Name,…` and runs the generic story checks and the sections of just those components.
  2. `pnpm check:full` is the whole gate: `pnpm check`, the type check, the Storybook build, `storybook:check`, `components:check` and `tokens:browser`. It runs once before a push to main. A GitHub Actions copy of it was tried and removed as redundant: the owner and Claude Code already run it before every push, and it didn't gate the Pages deploy.
  3. Commits are small and local; pushes are batched, and the owner decides when.
  4. `components:check` runs its page loops a few pages at a time (up to 4), runs axe once per story instead of twice, and waits for fonts and a quiet network instead of fixed pauses on docs and Introduction pages. The pauses that remain wait for real animations (menus, sheets), which are the point of those checks.
- **Why:** the full suite had grown to about 11 minutes (144 stories, 25 docs pages, all run one at a time, repeated for every push). Most pushes only touch one component.
- **Figma:** nothing to change.

## 072 · Autocomplete: a fast second Esc still clears the text
- **Decision:** the guard that stops the first Esc from also clearing the text now ends when the Esc key comes back up (`keyup`), with the old `setTimeout(0)` kept only as a fallback.
- **Why:** the first run of the GitHub Checks workflow failed "a second Esc clears the text" in both themes. With the timer as the only reset, a second Esc that arrives before the timer fires (the browser handles input first, so on a slow machine or a held key it can) was swallowed as another "close". A probe showed the old code leaving the text in place and the new code clearing it. A person pressing Esc twice was never likely to hit it, but the behaviour is now exact.
- **Checks:** `components:check` waits for the field to update instead of reading it straight after the key press, and has a new check for the fast second Esc.
- **Figma:** nothing to change.

## 073 · Storybook controls: ready-made presets instead of free text
- **Decision:** the Controls panel offers choices wherever a free string was asked for. Stories only; no component API changes.
  1. **Slot presets** (selects): Dialog and BottomSheet `children` (short text, long text that scrolls, form) and `actions` (two buttons, one, destructive, none); NavBar links, actions and utilities; items for Menu, Select, Autocomplete (few, many, empty), Radio and SegmentedControl (two to five).
  2. **`autoComplete`** is a select of the standard tokens.
  3. **Sample text** fills the empty strings (`errorMessage`, MenuItem `description`, `shortcut` and `tag`, Logo `label`, password labels), and `errorMessage` shows only when `validation="error"` (`if`).
  4. **Link targets** (`href`, `logoHref`, `skipHref`) are a select of named targets (top, projects, home, external). The names are what the story URL carries; a mapping turns them into addresses.
  5. **Initial values** are selects: `defaultValue` on Radio, SegmentedControl, Select and Autocomplete; Input `value` ("initial value"); NavBar selected link and `defaultMenuOpen`. Checkbox, Switch and IconButton keep `isSelected` as their boolean.
  6. **Accessible names** (labels for screen readers) sit under "Accessibility labels" in the Controls panel.
  7. Logo `size` is a select.
- **Why:** a text box invites typos and, for links, can navigate the Storybook iframe away; empty strings showed as a "Set string" button; slots had no control at all.
- **Checks:** the Controls walk now sets a gated control's condition first, then compares with that, so gated and preset controls are tested like the others.
- **Not done:** a "force state" control (hover, pressed, focus) is left for later.
- **Figma:** nothing to change.

## 074 · Introduction page follows the updated Figma frame
- **Decision:** the Introduction matches the Figma frame "Introduction / Desktop" (node 2475:2348) again: every section height equals Figma's (header 448, later 444 after decision 083; How it’s made 344, case study 196, stack 420, Foundations 288, Components 648, contact 196; 2780 in all).
  1. **Content:** "Built to be reused" is gone; the stack list has seven rows (Vite and pnpm, GitHub Pages removed) and a new intro; the case study ends with a "Code on GitHub" link in place of the decision-log link; the byline has only LinkedIn; the actions are "Explore foundations" and "View resume"; the contact box has "Get in touch" and "Email me".
  2. **Style:** stat numbers are `heading/2xl-bold` with `Text/Neutral/Subtlest` labels; the byline author is `detail/sm-light`; the lede is `container-lg` wide; the stat dividers are size md (2px); the page gap is `space-10`; cards are `body/sm/sm-bold` titles with `body/xs/xs-regular` text and a `space-1` gap, with a `space-4` row gap (`.intro-cards`).
  3. **Borders** are drawn inside the box (a `::before`, as the components do), because Figma's strokes sit inside the frame and a CSS border would add 2px to every card.
  4. **Follow-up (after the owner's revisions):** the byline author is `body/sm/sm-regular` again, and the Doc Cards use `body/md/md-bold` titles with `body/sm/sm-regular` text (Foundations 328, Components 768). **Mobile** follows the "Introduction / Mobile" frame: the page margin is 20px (the docs page's 40px side padding is pulled back with `-mx-5` below md), sections are `space-12` apart below lg and `space-10` from lg, cards stack in one column with a `space-6` row gap (`space-4` from lg), and the stat dividers hide. The measured mobile heights match the frame wherever its content is the same (header parts, How it’s made 756, case study 340, contact 252); the mobile frame itself still shows the older content (Browse components, a decision-log link, nine stack rows, "Built to be reused"), so the desktop frame is the source for the copy.
  5. **Hero buttons (Figma node 2494:2626):** the primary is "Open portfolio" (arrow-right after) and goes to the site root (`../`, in the top window); the secondary is "Explore foundations", with no icon. "View resume" is gone, so `RESUME` is removed. Until `apps/portfolio` exists the site root redirects back to this Storybook, so "Open portfolio" lands here again.
  6. **Display scale (decision 083):** the title is still display md, now 32/40 on phones and 40/48 from md (it was 32/36 and 48/52). The header is 444px on desktop and 492px on phones, which are Figma's heights again (mobile headline 296px wide, one line). The Foundations section measures 348px against Figma's 328px, because two card descriptions wrap to three lines; that was already so before 083.
- **Open (resolved):** Figma's "View resume" has no link target in the repo. It points to the LinkedIn profile until a resume file or URL exists (`RESUME` in `IntroductionPage.tsx`).
- **Figma:** nothing to change.

## 075 · The NavBar menu icon morphs from menu to x
- **Decision:** below lg, the NavBar's MenuButton icon doesn't swap, it morphs, in step with NavBarMenu.
  - **Opening** (`duration-moderate` in total): the top and bottom lines slide to the middle while the middle line fades (`opacity-100` → `opacity-0`), `duration-fast`. Then they turn ±45° into the x, `duration-fast`.
  - **Closing:** everything returns in one `duration-fast` step, as NavBarMenu closes one step faster than it opens.
  - **Easing:** `ease-standard` throughout, since the icon changes in place.
  - **Reduced motion:** an instant swap with no movement.
  - The aria-label still switches between "Open menu" and "Close menu"; the icon stays `aria-hidden`.
- **Geometry:** the rest state is exactly Lucide's `menu` (lines at y 5, 12 and 19, x 4 → 20, stroke 2, round caps) and the end state exactly Lucide's `x`. The top and bottom lines move 7 units and turn about their own centres, stretched by 1.054 to Lucide's x length (diagonal 16.97 plus the round caps). These numbers are icon geometry, like path data, so they're the one allowed exception to "tokens only" here.
- **Why:** the swap felt abrupt next to the sliding NavBarMenu. Moving and turning at once gives a lopsided ">" shape halfway through, so opening runs in two steps. My first draft split closing into two 50ms halves, but no token exists for 50ms, so closing is a single step. A Figma line layer has no height, so it didn't turn about its middle and the x ended off-centre. The draft now uses rounded bars, and I checked the end state against Lucide's x.
- **Figma:** the spec and live preview are in the Drafts section "MenuButton Motion · menu to x (Draft)" (node 2471:2314, timeline 2.2s), and the NavBar description now covers the motion.
- **For Claude Code:** build it inside NavBar (not exported) as an inline SVG at the IconButton's icon size. Each moving line sits in its own `<g>`: the outer one translates, the inner one rotates and scales, with `transform-box: fill-box` and `transform-origin: center`. Opening delays the turn by `duration-fast`; closing has no delay. Transitions sit behind `motion-safe:`. Durations and easing use tokens only.
- **Built:** `components/NavBar/MenuIcon.tsx` and `styles/menu-icon.css`.

## 076 · NavBarItem: the current page is violet text with an underline bar
- **Decision:** a selected NavBarItem has no fill. Its label is `Text/Highlight/Default`, the iconAfter chevron is `Icon/Highlight/Default`, and a SelectedIndicator bar runs under the content.
  - **Bar:** `border-width-2` tall, `Border/Highlight/Default`, `radius-full`. It is inset by the item's side padding (`space-2` at sm, `space-3` at md) and sits `space-1` above the item's bottom edge.
  - **Selected on hover:** the hover fill (`Background/Highlight/Subtlest Hover`) with `Text/Highlight/Hover`, `Icon/Highlight/Hover` and a `Border/Highlight/Hover` bar.
  - **Focused:** the FocusRing on the edge, and the bar stays.
  - The label weight never changes, so nothing shifts.
- **Why:** the owner replaced the `Background/Highlight/Selected` fill with highlight text for a lighter bar. On its own, the violet label differs from the grey ones in hue but hardly in lightness (about 1.1:1), so the current page would rely on colour alone (WCAG 1.4.1). The bar gives a cue that doesn't depend on colour. It clears 3:1 against the bar in both themes (about 5.4:1), and the text still clears 4.5:1 (about 8:1). The chevron was still `Icon/Neutral/Default` when selected, so it now follows the label again.
- **Figma:** NavBarItem (2199:3118) variants and descriptions, the NavBar description and the NavBar page docs are updated.
- **For Claude Code:** style it from `aria-current="page"`. The bar is an absolutely positioned `::after` (`inset-x-2` / `inset-x-3`, `bottom-1`, height `border-width-2`, `rounded-full`), so it takes no layout space. Remove the selected fill.

## 077 · MenuItem gets iconAfter; the language link shows arrow-left-right
- **Decision:** MenuItem has a new `iconAfter` boolean (default false) with a swappable IconAfter icon.
  - It has the same size and colour as IconBefore and sits straight after the label, so the label pushes it to the end of the row.
  - Trailing order: iconAfter, Tag, shortcut, submenu chevron.
  - It doesn't go with `showSubmenu`, which already ends the row with a chevron-right.
- **Use:** in NavBarMenu, the language link ("Português" / "English") shows a globe before and Lucide `arrow-left-right` after, which reads as "switch to the other language". It stays a plain link, never a dropdown, so `chevron-down` was not used. With three or more languages the list has no iconAfter.
- **Icons:** `arrow-left-right` is new in Icons & Media (Lucide `ArrowLeftRight`, 2px stroke outlined, `Icon/Neutral/Default`) and is in the Icon wrapper's preferred values.
- **Code:** `iconAfter` takes a lucide icon the same way as `iconBefore`. Both are `aria-hidden`, so the label alone names the item.
- **Figma:** MenuItem (2144:965) has the property in all 72 variants. The MenuItem, NavBarMenu and Menu page docs are updated.

## 078 · MenuSectionHeader is 24px; NavBarMenu opens with a "Menu" header
- **Decision:** MenuSectionHeader is 24px tall (`size-md`, was 32px `size-lg`), in every Menu size. The text and padding are unchanged (`body/xs/xs-bold`, `Text/Neutral/Subtlest`, `space-3` on the sides).
  - The gap around the header now does the spacing: `space-1` in a floating Menu, `space-2` in NavBarMenu.
- **NavBarMenu:** the children slot starts with a MenuSectionHeader "Menu", then the links, the Divider and the language link, all `space-2` apart.
  - **Naming:** the visible header also names the Dialog (`aria-labelledby` pointing at it). The dialog drops its `aria-label="Menu"`, so screen readers hear the name once.
  - **Code:** the links sit in a `MenuSection` whose `<Header>` is that title. The language link sits in its own section after the Divider.
- **Why:** the owner shortened the header because NavBarMenu items are now 8px apart, so 32px left too much air above the links. I checked 24px in a floating Menu ("Sort by" / "Show" with a Divider) as well, and it reads well there too.
- **Figma:** MenuSectionHeader (2274:1614), the NavBarMenu (2370:455) and Menu page docs, and CLAUDE.md are updated.
- **Fixed on the way:** some component descriptions had stored HTML entities as literal text (`&quot;`). They now hold plain text.

## 079 · NavBarItem selected: neutral text, violet bar with round ends
- **Decision:** this replaces 076's colours. A selected NavBarItem's label is `Text/Neutral/Default` and its chevron `Icon/Neutral/Default`, one step stronger than the other links (`Neutral/Subtle`). This also holds on hover and focus.
  - The bar is unchanged in size and place, and it is the only coloured part: `Border/Highlight/Default`, `Border/Highlight/Hover` on hover.
  - The bar's ends are fully round. It is a filled shape `border-width-2` tall with `radius-full`.
- **Why:** the owner prefers a calmer bar with the colour kept to the indicator. The text still clears 4.5:1, and the bar remains the cue that doesn't rely on colour (WCAG 1.4.1).
  - The round ends: in code the bar was a 2px `border-top` on a zero-height `::after`. A border on a box with no height doesn't round its ends the way a filled box does, so the ends looked square. A filled box with `rounded-full` gives a true capsule, as in Figma.
- **Figma:** NavBarItem (2199:3118) selected variants, its description, the NavBar description and the NavBar page docs are updated.

## 080 · Introduction: "See portfolio" opens edupgferreira.com in a new tab
- **Decision:** the hero's "Open portfolio" is now "See portfolio" (arrow-right after) and links to `https://edupgferreira.com/`, always in a new tab (`target="_blank"`, `rel="noopener noreferrer"`, with the "(opens in a new tab)" text for screen readers). The address is set already: until the portfolio exists the site root redirects to this Storybook.
- **Contact box (Figma node 2494:2822):** "Get in touch" (LinkedIn, new tab) has the LinkedIn mark before its label, and the second button, which was "Email me", is another "See portfolio" with no icon. The email address stays as a link under the buttons.
- **LinkedIn icon:** Lucide has no brand icons, so `Linkedin` is a custom icon in `packages/ui/src/icons` (path from the Figma `linkedin` icon, same `size` and `color` props as Pix) and is exported from the package.
- **Supersedes:** item 5 of decision 074, where the hero button went to `../` in the top window.

## 081 · NavBar: switch Utilities and Buttons on and off, one to three Buttons
- **Decision:** the NavBar's Actions can be configured. These Figma booleans are new; none adds a variant.
  - `showUtilities` (default true) shows the Utilities group: the LanguageButton and ThemeButton from lg, and the ThemeButton below lg.
  - `showButtons` (default true) shows ButtonGroup from lg: the vertical Divider (`showDivider`), then Buttons (`space-2` apart).
  - Buttons holds one to three md Buttons, the primary always last. `showSecondaryButton` and `showTertiaryButton` (both default false) add a secondary and then a tertiary before it: tertiary · secondary · primary.
  - The three Buttons are exposed instances, so designers edit their labels and icons from the NavBar's panel.
- **Divider:** it now sits inside ButtonGroup, so it can't show without Buttons. Figma shows `showDivider` and the extra-button toggles only while `showButtons` is on. When Utilities is off, designers turn `showDivider` off. Code already draws the Divider only when both groups have content, and `showDivider={false}` still hides it.
- **Below lg:** `showButtons` has no effect, because the main action lives in NavBarMenu's `actions`.
- **Code mapping:** Figma's group toggles are design only; a group shows when you pass its content.
  - Utilities: `languageLabel` (with `languageMenu`) plus `utilities` (`compactActions` below lg).
  - Buttons: `actions`, one to three Buttons that the NavBar lays out in a row with `gap-2`, in the order given, primary last.
  - `showDivider` stays a prop (default true).
- **Why:** the owner wants to switch Buttons and Utilities on and off per design, and to keep the Divider for when both show. Booleans avoid multiplying the five variants. Nesting the Divider inside ButtonGroup makes the impossible case (a Divider with no buttons) impossible in Figma as well. Before this, a second Button in `actions` would have sat `space-3` from the first, because `actions` went straight into the Actions row.
- **Figma:** NavBar (2253:130) structure and description, the Properties table (four new rows, updated notes) and a new Usage example, "actions (lg)" (2549:1045), are updated.

## 082 · NavBar size: sm (32px, default) or md (40px) controls from lg; square IconButtons
- **Decision:** the NavBar has a `size` prop, `sm` (default) or `md`. It applies from lg and gives every control in the bar one height.
  - **sm:** NavBarItem sm, Button sm and IconButton sm. 32px, `radius-sm`, 16px icons.
  - **md:** NavBarItem md, Button md and IconButton md. 40px, `radius-md`, 20px icons; the NavBarItem chevron stays 16px.
  - Labels are 14px semibold in both, the bar stays 64px, and the Divider stays 32px (`size-lg`).
  - **LanguageButton exception:** its side padding now follows the NavBarItems': `space-2` at sm, `space-3` at md, instead of Button's `space-3` / `space-4`.
- **IconButtons:** every IconButton in the NavBar (ThemeButton, and MenuButton below lg) is `shape="default"`, no longer `circle`.
- **Below lg:** one size only. The IconButtons stay md (40px), as they're tapped; the base variants carry `size=sm` in Figma, and `size` has no effect there.
- **Why:** the owner wanted smaller action buttons and square icon buttons. At each size the three components share height, radius, icon size and type, so pairing them by size keeps the bar on one line and one rhythm. 32px targets with 8px gaps still meet WCAG 2.5.8 (24px minimum). The square IconButton echoes the NavBarItem's hover fill shape.
- **Figma:** NavBar (2253:130) has a `size` variant property and two new variants (lg md, scrolled false and true: 2553:592, 2553:611). The Overview matrix rows are now size → scrolled. The description, the Properties table (`size` row, Button notes), the Usage caption, and the NavBarItem description and docs are updated.
- **For Claude Code:** the NavBar passes `size` down by context to its NavBarItems, its LanguageButton, and the Buttons and IconButtons in `utilities` and `actions`, so consumers don't repeat it. A size set on a child wins. Below lg, `compactActions` and the menu button stay md.
- **Follow-up (Figma only):** the md variants had lost their links to `showUtilities`, `showButtons`, `showDivider`, `showSecondaryButton` and `showTertiaryButton` when they were cloned, so those toggles didn't appear at md. They're linked again. The booleans now sit in panel order `showUtilities`, `showButtons`, `showDivider`, `showSecondaryButton`, `showTertiaryButton`; every instance kept its values. At base only `showUtilities` appears, because the phone bar has no Buttons group. No code change.

## 083 · Display scale: sm 32/40, md 40/48, lg 48/56 from md, one step smaller on phones
- **Decision:** from md (768px), Display continues the type scale straight after `heading/2xl` (28/36): 32 → 40 → 48. On phones (Layout base) every display style steps down one size, so the three stay distinct at every breakpoint.

  | Style | From md | Phones (base) |
  |---|---|---|
  | `display/lg-semibold` | 48/56, `letter-spacing-tighter` (-0.96px) | 40/48, `letter-spacing-tight` (-0.64px) |
  | `display/md-semibold` | 40/48, `letter-spacing-tight` (-0.64px) | 32/40, `letter-spacing-snug` (-0.32px) |
  | `display/sm-semibold` | 32/40, `letter-spacing-snug` (-0.32px) | 28/36, `letter-spacing-snug` (-0.32px) |

  - Each size always uses the same letter-spacing: 48 tighter, 40 tight, 32 and 28 snug.
  - All three styles change size at md on their own (Layout Display variables), as `field-*` does.
- **Trade-off:** on phones, display sm (28/36) is the size of `heading/2xl`, in a different typeface (Familjen Grotesk SemiBold vs Aileron). The "no repeated size" rule holds from md up. A separate `display-xs` was considered and dropped: it would only have been display sm on phones, and the Layout variables already do that swap without a second class.
- **Primitives:** each font size now pairs with the line height of the same name.
  - Font size: `font-size-4xl` 48 → **40**, `font-size-5xl` 64 → **48**.
  - Line height: `line-height-3xl` **40**, `line-height-4xl` **48**, `line-height-5xl` **56**. In code these were 36, 52 and 68, which never matched Figma.
  - Nothing uses 64px type any more.
  - `letter-spacing-tightest` (-1.92px) is unused. The owner keeps it for a possible larger display size.
- **Why:** the owner wants the display scale to start above the largest heading and to keep a smaller step on phones. Two earlier versions were wrong:
  - Stepping only lg down made lg and md identical on phones.
  - Fixing every size everywhere lost the phone step.
- **Fixed in Foundations on the way:**
  - The Typography page's Specs column was wrong for every display row. It said 64/68, 48/52 and 32/36, values that never existed as tokens.
  - The token tags read `body-md-md-regular` (and so on) instead of `body-md-regular`, and `link-*-regular` instead of `link-*-semibold`.
  - The `field-md-semibold` preview used the regular style.
  - The LG preview read "Text content", and the Display section's header didn't wrap.
  - Several variable descriptions were stale or wrong: line-height 3xl said 36, `line-height-md` said it pairs with "font-size-md", and field line-height pointed at Tailwind's removed `leading-6` / `leading-5`. Every typography and Display variable description is now rewritten.
- **Figma:** Foundations primitives, the Layout Display variables, the three display text style descriptions and the Typography page (Specs, Display section text and the page intro). The Components file states no display sizes, so nothing there changes beyond the published styles.

## 084 · Figma previews in lg by default; code stays mobile-first
- **Decision:** in Figma, the Layout collection's default mode is **lg**. It is the first mode, so lg, md, base appear in that order in the Variables panel. In code, nothing changes: base is the default and md and lg are media queries from 768 and 1024px.
- **What it changes in Figma:**
  - Any frame without an explicit Layout mode now shows desktop values.
  - So do the text style labels and the style picker. `display/lg-semibold · 48/56` and `field/md-regular · 14/20` used to read as the phone values.
  - Every phone frame sets **base** explicitly. That covers the three NavBar `breakpoint: base` variants, NavBarMenu's `Component Frame`, the phone `Example Canvas`es, the Introduction / Mobile draft, and the two 375px mock-ups in the Header explorations draft. A scan of all three files found no other content that relied on the default mode.
- **Why:** the owner found the phone values in the style labels misleading. "display/lg-semibold · 40/48" looked like a wrong style, because Figma resolves a style's label in the collection's default mode. Desktop is where the docs and most designs are read; phones are always set on purpose.
- **Token export:** `docs/handoff/tokens/figma-export.js` now writes mode values by name in a fixed order (`base, md, lg` for Layout), not in Figma's column order. With lg first in Figma, the old index-based export would have labelled lg values as base. `scripts/tokens/ingest.mjs` is unchanged.
- **Figma:** the Grid page's Layout text and `claude/component-docs-standard.md` (§1, §2, §10) now say so. The owner moves the lg column first in the Variables panel, because the Plugin API can't reorder modes.

## 085 · Docs kit: page titles in display lg; every Docs kit description rewritten
- **Decision:** the owner changed the Docs kit in Foundations' Local components. `Docs/Header`'s title (category, slash and page title) is now `display/lg-semibold`, not `display/md-semibold`. Storybook's Foundations pages follow it.
- **Descriptions:** every Docs kit component and Logo now has a full description in the §8 format (purpose, Props, spec): `Docs/Header`, `Docs/Divider`, `Docs/SectionHeader`, `Docs/TableItem`, `Docs/CodeTag`, `Docs/TableHeader` and `Logo`. The old ones left out variants and props that exist:
  - Header's `spaced` / `compact` and its show toggles;
  - CodeTag's `linked` variant;
  - TableItem's `stamp` and `background-stamp`;
  - TableHeader's `showIcon`;
  - the Divider weights;
  - Logo's radius steps.
- **Storybook:** the Foundations pages' title (`Page` in `packages/ui/src/foundations/ui.tsx`) moves from `display-md-semibold` to `display-lg-semibold`, to match the Figma doc pages side by side. The Introduction page keeps `display-md-semibold`, as in its own Figma frames. Section headings stay `heading-xl-semibold`.
- **Open:**
  - `Docs/SectionHeader` has a `stack` variant that is identical to `default`.
  - The `background-stamp` backdrop is a raw gradient, the only Docs kit fill not bound to tokens.

## 086 · Introduction contact box: "See portfolio" leads, highlighted
- **Decision:** the last section's buttons follow Figma node 2494:2625, on desktop and phones.
  - First: "See portfolio", `highlight` variant, with the external-link icon after the label. It opens `edupgferreira.com` in a new tab.
  - Second: "Get in touch", `secondary`, with no icon (the LinkedIn mark before it is gone). It still opens LinkedIn in a new tab; the screen-reader text says so.
- **Supersedes:** the contact-box part of decision 080, which had "Get in touch" first with the LinkedIn mark and a second "See portfolio" without an icon. The hero's buttons are unchanged.
- **Code:** `LinkButton` in `IntroductionPage.tsx` accepts `highlight`. The `Linkedin` icon stays in the package and the Icons page; nothing on the Introduction uses it now.
- **Figma:** nothing to change.

## 087 · NavBar: an almost clear fill at rest, the dense one once scrolled or with the menu open
- **Decision:** the NavBar has two fills, both with `blur-bar`, as in Figma node 2253:130.
  - At rest (the top of the page, menu closed): `Surface/Blur Subtlest` (`bg-blur-subtlest`, 8%), so the page or hero background shows through up to the top edge.
  - Once the page scrolls, or while NavBarMenu is open: `Surface/Blur Strong` (`bg-blur-strong`, 92%).
  - The fill fades at `duration-fast` `ease-standard`. The 1px bottom line still shows only when scrolled.
  - `isScrolled` now forces the dense fill as well as the line.
- **Why two fills:** at 8% the links can drop to about 1.2:1 over a case study cover. At 92% they stay above 6:1.
- **Why not `Surface/Blur On Solid`:** it is white in both modes, so it shows as a grey strip in Dark.
- **Supersedes:** point 2 of decision 065, for the bar at rest only.
- **Reduced transparency:** the generated rules are unchanged (decision 068). The blur turns off, the dense fill becomes `Surface/Base`, and the bar at rest keeps its 8% fill.
- **New tokens:** `Color/Alpha/Neutral Dark/8` and `Surface/Blur Subtlest` (White 8% in Light, the page grey at 8% in Dark).

## 088 · Ambient background: one glide, then rest
- **Decision:** a page may have one decorative background that moves. It glides once to a new place over `duration-ambient` (4800ms, `ease-expressive`) as the page opens, then rests. It glides again only when it has left the screen and come back, and only after `delay-ambient` (3000ms) of rest. With Reduce motion on, it never moves.
- **The exception:** this is the one exception to "nothing moves on its own", and to the 400ms ceiling on durations. Never in components, or on anything people read or press.
- **No pause button:** each glide ends within 5 seconds, two glides never run together and there is no timer, so WCAG 2.2.2 doesn't ask for one.
- **Rejected:**
  - A continuous drift: it needs a pause button.
  - A repeat on a timer: a grey area under 2.2.2.
- **Figma:** Foundations, Motion page (node 926:947): the two variables and the “Ambient background” section.

## 089 · NavBarItem hover: an underline bar, no fill
- **Decision:** this replaces the hover fill in decisions 076 and 079. A hovered NavBarItem has no fill: the 2px bar underlines its content while the pointer is over it, in `Border/Highlight/Hover`, and goes when the pointer leaves. The label and chevron don't change. Pressed (touch) is the same.
  - **Current page:** also no fill on hover. Its bar turns `Border/Highlight/Hover`.
  - **Motion:** the bar fades in and out at `duration-fast` · `ease-standard`.
  - **Unchanged:** rest, focus, sizes, spacing, and the hover fills of the LanguageButton, ThemeButton and Buttons.
- **Why:** a calmer bar, and hover uses the same shape as the current page.
- **Figma:** NavBarItem (2199:3118) is already updated.

## 090 · Hover colours fade at duration-fast
- **Decision:** colour changes on hover and press take `duration-fast` · `ease-standard`, through one utility, `hover-fade` (`styles/hover-fade.css`): text, background, border and opacity. It is on Button, IconButton, CloseButton, Checkbox, Radio, Switch, fields, SegmentedControlItem, interactive Tags, NavBar, NavBarItem's bar and the Introduction page's links.
- **Instant, on purpose:**
  - MenuItem: its highlight has to keep up with the pointer and the arrow keys.
  - The focus ring and a field's focus border: keyboard users need to see where they are at once.
  - Error borders: an error is information, not a hover.
- **Theme switch:** `useTheme` sets `data-theme-switching` on `<html>` while it applies the theme, so nothing fades and controls don't lag behind the page.
- **Rejected:** Tailwind's `transition-colors`, which also fades the focus ring's outline.
- **Figma:** the Motion page in Foundations (node 926:947).

## 091 · Studio name, favicon and app icons
- **Name:** the studio is “Edu Ferreira Studio”, with no apostrophe. Two lines beside the Logo (“Edu Ferreira Studio” / “Design system”) in Storybook's menu; one line (“Edu Ferreira Studio · Design system”) in the Introduction's header, the README and the redirect page. “By Eduardo Ferreira, Product Designer” stays (the person, not the studio), as do “Studio Design System” as the Introduction's title and “Studio DS” as the short name.
- **Icons:** `pnpm icons` draws them from the Logo's mark (`Logo/mark.json`) and the tokens into `packages/ui/src/brand`. Never edited by hand.
  - The favicon's mark is larger than the Logo's (26 of 32, not 24) so it reads at 16px, with the Logo's corners at the same size (2px at 16, where there's no token).
  - `favicon.svg` follows the browser's Light or Dark theme, not the ThemeButton.
  - App icons always use the Light colours. `icon-192.png` and `icon-512.png` have the Logo's `radius-md` corners.
  - The maskable mark stays inside the safe circle (80% of the width).
- **Figma:** Components file, “Favicon & App icons” page (node 2593:2).

## 092 · NavBar: an 88% fill and a gentler fade on scroll
- **Decision:** once the page scrolls or the menu is open, `Surface/Blur Strong` is 88% (was 92%), in both themes. The NavBar's fill and bottom line fade at `duration-moderate` (200ms) · `ease-standard` (was `duration-fast`). At rest nothing changes. No new token: `Color/Alpha/White/92` and `Neutral Dark/92` became `/88`.
- **Why:** 92, 88, 84 and 80% were compared over dark, light and colourful covers. At 88% the lowest link contrast was 5.7:1 in Light and 7.1:1 in Dark. From 84% down, the bar turns grey over dark covers in Light.
- **The change on scroll stays:** at a fixed 8%, links drop to about 1.4:1 over a dark cover.
- **Replaces:** the 92% fill in 065 and 087, and the NavBar's `duration-fast` in 087 and 090. `duration-fast` itself is unchanged.

## 093 · Avatar: a circle for people, with initials and an icon as fallbacks
- **Decision:** Avatar is always a circle (`radius-full`) and only for people. It shows the photo, then the initials if there is no photo or it fails, then the `user` icon if there is no name. Sizes: sm 32, md 40 (default), lg 48, xl 64px.
- **Why:**
  - Circle for people and rounded square for brands (like the Logo), so the shape alone tells them apart.
  - The sizes match the control heights (32, 40, 48), plus 64 for a profile.
  - A neutral fill, because violet means selected or highlighted.
  - Photos are cropped so the head fills about 70% of the height, to read at 32px.
- **Left out until something needs them:** a status dot and avatar groups.
- **Figma:** Components file, “Avatar” page (set 2622:1228, docs 2622:1229 and 2624:52).

## 094 · body/lg: a 20px body style for lead text
- **Decision:** two new text styles, `body-lg-regular` and `body-lg-semibold`: 20/28, no letter spacing, from the existing size and line-height variables.
- **Use:** the lead text under a display title, such as a hero’s subtitle: two or three lines, once per page. `body-lg-semibold` is for key words inside it. Everything else stays `body-md`.
- **Not a title style:** `body-lg-semibold` has the same values as `heading-lg-semibold`. Titles use the heading one.
- **Figma:** Foundations file, text styles `body/lg/lg-regular` and `body/lg/lg-semibold`.

## 095 · NavBarMenu: the main action follows the links
- **Decision:** the main action sits `space-7` (28px) under the language link, with `space-3` between actions. Any space left stays empty below it, and when the content is taller than the screen the whole menu scrolls, with the Button last and `space-8` below.
- **Why:** with only a few links, the button pinned to the bottom looked cut off from the menu.
- **Replaces:** “at the bottom” in decisions 046 and 048.
- **Figma:** Components file, NavBarMenu (node 2370:455).

## 096 · Social icons are outlined
- **Decision:** every social network icon is outlined: a 20px frame on the 24px grid with a 2px stroke. A network added later follows the same style. LinkedIn is redrawn from a filled square to an outlined one, and Instagram is added.
- **Why:** all networks share one style, which also matches Lucide's line icons next to them.
- **Code:** `Linkedin` and `Instagram` from `@studio/ui`, with `size` and `color`. Their paths come from the Figma SVG exports.
- **Credit:** the LinkedIn letters come from Tabler Icons (MIT).
- **Figma:** Icons & Media file, `linkedin` (node 106:207) and `instagram` (node 163:188).

## 097 · Tag: semibold label and 8px side padding
- **Decision:** the Tag's label is `body/xs/xs-semibold` (was `xs-bold`) and it has `space-2` (8px) on each side (was `space-1`). Height, gap and radius are unchanged.
- **Why:** a lighter label with more room around it, so Tags are easier to read and compete less with the text beside them.
- **Applies to:** every Tag, including those in Select and MenuItem.
- **Figma:** Components file, Tag (node 2127:16740).

## 098 · NavBar: nothing selected at the top, then the section in view
- **Decision:** at the top of the page no link is selected. On a one-page site the selected link is then the section in view, from the new `useCurrentSection` hook (exported by `@studio/ui`), and the phone menu shows the same one.
- **Why:** at the top of a one-page site no section is current yet, so a selected link says something untrue.
- **Following the page:** a section is current once its top passes its scroll margin (the bar's height: `space-14`, and `space-16` from lg). At the bottom the last section is current, even if it is too short to get there. Following the scroll never changes the address or the history.
- **Pressing a link:** the value holds while the page scrolls and changes once, on arrival. A pressed section too near the end to reach the bar stays selected until the page moves again. Scrolling by wheel, touch or keys hands control back to the scroll.
- **aria-current:** `location` for a link with a hash (a section), `page` otherwise.
- **NavBarMenu focus:** after a tap or click it goes to the menu itself, so no row looks highlighted; after a keyboard press, to the selected link or the first one.
- **Updates:** 046 and 048 (the first link focused, the current page checked).
- **Figma:** Components file, NavBar (2253:130), NavBarItem (2199:3118), NavBarMenu (2370:455).

## 099 · NavBar: a slower menu icon
- **Decision:** the menu icon's steps are `duration-moderate` each. Opening takes `duration-slower` in total (400ms: the lines meet, then turn) and closing one `duration-moderate` step (200ms). Easing, geometry and reduced motion are unchanged.
- **Why:** the owner found the turn too quick to notice.
- **Updates:** 075's timings. The icon now finishes after NavBarMenu, which keeps its own `duration-moderate` in and `duration-fast` out.
- **Figma:** the NavBar description, the Drafts preview (node 2471:2314) and the Motion page in Foundations.

## 100 · NavBarMenu: a swipe down closes it
- **Decision:** on a touch screen, a swipe down closes NavBarMenu. It takes one finger, at least 64px (`space-16`), mostly downwards, and only when the menu starts scrolled to its top.
- **Why:** it is how people expect to put a full-page menu away on a phone, and the menu already leaves downwards.
- **Motion:** the menu (everything below the bar) follows the finger, so the page shows behind it. Released past the distance, it slides out at `duration-slow` with `ease-enter`, not `ease-exit`: a curve that starts slowly would look like a stall after a moving finger. Released short, it slides back at `duration-moderate` with `ease-standard`. With Reduce motion on, nothing follows.
- **How:** the Web Animations API animates `translate`: paused and wound to the finger while dragging, then played. No inline style is written.
- **Accessibility:** it is only a shortcut (WCAG 2.5.1). The menu button, Esc and the links still close the menu.
- **The browser:** the menu has `overscroll-contain`, and a downward drag from its top doesn't reach pull-to-refresh.
- **Figma:** NavBar (2253:130), NavBarMenu (2370:455), the NavBar page docs and the Motion page.
