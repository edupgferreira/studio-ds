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
