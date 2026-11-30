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
