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
