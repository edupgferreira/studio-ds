# Portfolio

A static site (Vite + React) built only with `@studio/ui` components and tokens. It's served at the root of the GitHub Pages site.

`pnpm dev:portfolio` runs it and `pnpm build:portfolio` builds it. The current version is **Portfolio v1**: the “Portfolio / Home” frame in Figma (node `9:186`), with the NavBar, the hero banner and its glow background, three projects under Work (CaseItem, with their texts in `src/content/cases.ts`), the Experience list (`src/content/experience.ts`), the About section (`src/content/about.ts`) and the Footer (`src/content/contact.ts`). The case rows, the section copy and the empty scroll-test space are placeholders, to replace before the site goes public.

It lives on the `portfolio` branch for now: once `apps/portfolio/index.html` is on `main`, the Pages workflow publishes it at the site's root.

The favicon and app icons come from `packages/ui/src/brand` at build time (`pnpm icons`). There is no second copy here.
