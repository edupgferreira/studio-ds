# Portfolio

A static site (Vite + React) built only with `@studio/ui` components and tokens. It's served at the root of the GitHub Pages site.

`pnpm dev:portfolio` runs it and `pnpm build:portfolio` builds it. So far it holds the NavBar, the hero banner and its glow background; the rest of the page isn’t built yet.

It lives on the `portfolio` branch for now: once `apps/portfolio/index.html` is on `main`, the Pages workflow publishes it at the site's root.

The favicon and app icons come from `packages/ui/src/brand` at build time (`pnpm icons`). There is no second copy here.
