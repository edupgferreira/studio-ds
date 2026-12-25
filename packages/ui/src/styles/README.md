# Styles

`index.css` is the entry point. Apps import it once, as `@studio/ui/styles.css`.

| File | What it is |
|---|---|
| `index.css` | Imports everything below, in order: fonts, tokens, motion, theme, base, focus, touch target, popover, indicator, hover fade, menu icon. |
| `fonts.css` | `@font-face` for the fonts the text styles use, and only those. |
| `theme.css` | The Tailwind v4 theme. Tailwind's default theme and its preflight are **not** imported, so no default colour, spacing, size, radius, font, shadow, breakpoint or easing exists. |
| `theme.generated.css` | **Generated** (`pnpm tokens`). Every token mapping, the text and effect utilities. Don't edit by hand. |
| `base.css` | A small reset and the page defaults (body/md/md-regular on Surface/Base), using tokens only. |
| `motion.css` | Reduced motion: every duration collapses to `duration-fast`. |
| `focus.css` | The FocusRing utilities. The 2px gap is `border-width-2`, and the radius + 2px of an outside ring comes from the browser, so no raw value is needed. |
| `touch-target.css` | The `touch-target` utility. |
| `indicator.css` | The `indicator-bar` utility (a bar `border-width-2` tall, `radius-full`, `Border/Highlight/Default`) and `indicator-bar-hover` (`Border/Highlight/Hover`): Tailwind has no height from a border width or background in a border colour. |
| `hover-fade.css` | The `hover-fade` utility: colour changes on hover and press take `duration-fast`. The focus ring is left out, and nothing fades while the theme switches. The NavBar adds `duration-moderate` (decision 092). |
| `menu-icon.css` | The NavBar's menu icon, which turns from menu into x while the menu is open (decision 075). |
| `popover.css` | The `popover-trigger-width` utility: a Select or Autocomplete list as wide as its field. |

Hand-written CSS here is checked by Stylelint (`pnpm lint:css`): no raw length, colour, time or curve. The exceptions Figma allows (the Spinner's one turn per second in `theme.css`, and the menu icon's geometry in `menu-icon.css`) are marked in place with a reason.

## Class names

Every class below comes from a token. If a token doesn't exist, the class doesn't either.

| Token | Class | Examples |
|---|---|---|
| Background (and Surface) | `bg-{palette}-{word}`, `bg-{surface}` | `bg-neutral-base`, `bg-highlight-subtle`, `bg-danger-default`, `bg-base`, `bg-alt`, `bg-overlay`, `bg-scrim`, `bg-blur`, `bg-blur-strong`, `bg-blur-subtlest` |
| Text | `text-{palette}-{word}` | `text-neutral-default`, `text-neutral-subtle`, `text-info-default`, `text-warning-on-solid` |
| Icon | `icon-{palette}-{word}` | `icon-neutral-default`, `icon-highlight-default` |
| Border | `border-{palette}-{word}` (also `divide-*`) | `border-neutral-strong`, `border-highlight-focus` |
| Border width | `border`, `border-1`, `border-2`, `border-4` (and the sides) | `border border-neutral-subtle`, `border-t-2` |
| Spacing, sizing | steps 0 to 20 only | `p-4`, `gap-2`, `mx-8`, `size-5`, `w-10` |
| Radius | `rounded-{none…2xl, full}` | `rounded-md` |
| Type scale | `text-{xs…5xl}`, `leading-*`, `tracking-*`, `font-{light,regular,semibold,bold}`, `font-{sans,mono,display}` | `text-sm`, `font-semibold` |
| Text styles | the Figma name without its group path | `body-md-regular`, `heading-2xl-bold`, `detail-sm-light`, `link-md-semibold`, `code-xs-regular`, `field-md-regular`, `display-lg-semibold` |
| Shadows | `shadow-{xs…xl}` | `shadow-md` (switches with the theme) |
| Blur styles | `blur-{bar,raised,floating,scrim}` | `blur-raised` (a background blur, plus a shadow); `blur-scrim` is a 2px backdrop blur for the ModalOverlay, with `bg-scrim` |
| Motion | `duration-*`, `ease-*`, `delay-tooltip` | `duration-moderate ease-enter` |
| Breakpoints | `sm:` `md:` `lg:` `xl:` | `md:p-8` (from 768px) |
| Opacity | `opacity-0`, `opacity-100` (no others) | `opacity-0` hides content but keeps its space |
| Z-index | `z-base`, `z-sticky`, `z-overlay`, `z-popover`, `z-tooltip` (no others) | `z-sticky` for the NavBar, `z-popover` for Menus |
| Indicator bar | `indicator-bar`, `indicator-bar-hover` | NavBarItem's bar, on the current page and on hover: `after:indicator-bar` |
| Hover fade | `hover-fade` | `hover-fade`, `after:hover-fade` on a pseudo-element that draws a border or bar |
| Containers | `max-w-{xs,sm,md,lg,page}`, `@xs:` … | `max-w-xs` |
| Focus ring | `focus-ring-edge`, `focus-ring-outside` | `data-focus-visible:focus-ring-edge` |
| Touch target | `touch-target` | `relative touch-target` |

**The role is in the class prefix, not the token name.** `bg-neutral-strong`, `border-neutral-strong` and `icon-neutral-strong` are three different tokens; `text-neutral-strong` doesn't exist because there is no `Text/Neutral/Strong`. A Surface token drops its role: `Surface/Scrim` is `bg-scrim`.

**Primitive colours are not classes.** `bg-violet-500` doesn't exist: components use the semantic tokens. (Storybook's colour page reads the Primitives straight from the CSS variables.)

**Dark mode is automatic.** The semantic tokens switch on `[data-theme="dark"]`, so `bg-neutral-base` is right in both themes. The `dark:` variant exists for the rare class that should differ. Themes nest: any element with `data-theme="light"` or `data-theme="dark"` sets its own colours, shadows and `color-scheme` for everything inside it, whatever the page's theme is.

**Text styles and responsive sizes.** `display-*` and `field-*` use the Layout variables. All three display styles and `field-*` change size at md on their own: `display-lg` 40/48 on phones, 48/56 from md; `display-md` 32/40, then 40/48; `display-sm` 28/36, then 32/40; `field-*` 16/24, then 14/20 (decisions 083, 084). Text styles carry no paragraph spacing (decision 028), so spacing between paragraphs is the layout's job.

## Ring, touch target and motion

- **Focus ring.** Add `focus-ring-edge`, or `focus-ring-outside` for strong fills and errors, behind the variant that says when to show it: `data-focus-visible:focus-ring-edge` (React Aria), `focus-visible:…`, or `group-data-[focus-visible]:…` for a box inside a labelled control. Use `aria-invalid:focus-ring-outside` or `data-[selected]:focus-ring-outside` to switch. The line is an outline and the halo a box-shadow, so it works with or without a border, and it merges with a `shadow-*` on the same element.
- **Touch target.** `relative touch-target` on an md control brings its hit area to 48px without changing the layout.
- **Reduced transparency.** Under `prefers-reduced-transparency: reduce` the generated theme turns every `blur-*` utility's backdrop filter off, and makes `--color-surface-blur` and `--color-surface-blur-strong` (so `bg-blur` and `bg-blur-strong`) `Surface/Base` in both themes. `bg-scrim` keeps its dim, and `bg-blur-subtle`, `bg-blur-subtlest` and `bg-blur-on-solid` keep their fill. Components write nothing for it. Browsers without `backdrop-filter` just show the fill. Never animate a blur radius.
- **Frosted fills.** `Surface/Blur Strong` is White 88% in Light and the Dark page grey (`Neutral/Dark/0`) at 88% in Dark (the NavBar once scrolled or with its menu open); `Surface/Blur` is White 64% and the page grey at 64%; `Surface/Blur Subtlest` is White 8% and the page grey at 8% (the NavBar at rest, decision 087), too clear for text over scrolling content. The page-grey steps are the primitives `--color-alpha-neutral-dark-8`, `-64` and `-88` (decisions 065, 087 and 092).
- **Reduced motion.** Never write a numeric duration or a custom curve. Movement (slide, rise, scale) goes behind `motion-safe:`. The Spinner (`animate-spin`) keeps turning.

## What the lint rules block

Tailwind can't switch off its bare-number classes, so ESLint blocks them in `packages/` and `apps/`: arbitrary values (`p-[13px]`), arbitrary properties and variants, numeric durations (`duration-150`), other opacities (`opacity-50`), z-index numbers (`z-10`), opacity modifiers on colours (`bg-neutral-base/50`), `-px` classes (`p-px`), border widths other than 1, 2 and 4 (`border-3`), and `ring-N` / `outline-N`. Inline `style` props are blocked too.
