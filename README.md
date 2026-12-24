# Edu Ferreira Studio · Design system

The design system in code (Studio DS for short), and the portfolio built with it.

- **Design source:** Figma (Foundations, Icons & Media, Components)
- **Stack:** React, TypeScript, Vite, Tailwind CSS v4 (defaults removed), React Aria Components, Storybook
- **Hosting:** GitHub Pages, on a custom domain

## Structure

```
studio-ds/
├── packages/
│   └── ui/                  # @studio/ui – the design system
│       └── src/
│           ├── tokens/      # CSS variables generated from Figma (never edit by hand)
│           ├── styles/      # Tailwind theme, focus ring, touch target, base styles
│           ├── icons/       # Custom icons not in Lucide (e.g. Pix)
│           ├── brand/       # Favicon and app icons, from `pnpm icons` (never edit by hand)
│           └── components/  # One folder per component, with its stories
├── apps/
│   └── portfolio/           # @studio/portfolio – the site, built from @studio/ui
├── docs/
│   ├── decisions.md         # Why things are the way they are
│   └── handoff/             # Claude Code brief and the Figma token export
└── .github/workflows/       # GitHub Pages deploy
```

The portfolio imports `@studio/ui` straight from the workspace. Nothing is published to npm.

## Getting started

Requirements: Node 22.12 or later (Node 26 is recommended: it is the version in `.nvmrc`, which CI uses) and pnpm 10 (`corepack enable`). On an older Node, pnpm warns when you install.

```bash
pnpm install
pnpm dev:ui          # Storybook for the design system
pnpm dev:portfolio   # the portfolio site
pnpm icons           # rebuild the favicon and app icons (needs Playwright)
```

> The packages are scaffolded but not initialised yet. The first session follows `docs/handoff/README.md` (the Claude Code brief) and `CLAUDE.md` → "Kick-off".

## Deploying

One GitHub Actions workflow builds a single site:

| URL | Content |
|---|---|
| `yourdomain.com/design-system/` | Storybook. It ships first, before the portfolio exists. |
| `yourdomain.com/` | The portfolio once it's built; until then, a redirect to the design system |

Without a custom domain, the same site lives at `edupgferreira.github.io/studio-ds/`.

Run it from the **Actions** tab ("Deploy to GitHub Pages"). It switches to deploy on every push to `main` once Storybook builds.

**Custom domain:** in **Settings → Pages**, set the source to "GitHub Actions", add your domain and turn on "Enforce HTTPS". Then add the DNS records GitHub shows at your domain registrar.

## Rules

The design system is strict: Tailwind's defaults are removed, so only Studio DS tokens exist and are used, and props match the Figma property names exactly. The full rules are in `CLAUDE.md`.
