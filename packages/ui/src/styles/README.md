# Styles

- `index.css`: imports Tailwind, the tokens and the theme. Apps import it once through `@studio/ui/styles.css`.
- `theme.css`: the Tailwind v4 `@theme`. Every default namespace is reset first, so only Studio DS tokens become utilities.
- `focus.css`: the shared FocusRing style (`:focus-visible`), on the edge or 2px outside.
- `touch-target.css`: the 48px `::before` hit area for md controls.
