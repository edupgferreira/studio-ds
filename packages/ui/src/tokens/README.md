# Tokens

Generated from the Figma variables in Studio DS – Foundations. **Don't edit these files by hand.** Regenerate them instead.

- `primitive.css`: raw scales (colour, spacing, sizing, radius, border width, type, blur, motion: duration, easing, delay).
- `semantic.css`: Light values on `:root`, Dark values on `[data-theme="dark"]`.
- `layout.css`: base values, with md and lg overrides in media queries at the Breakpoint tokens.
- `effects.css`: shadows, Light on `:root` and Dark on `[data-theme="dark"]`.

Variable names follow the code syntax set in Figma (e.g. `--color-bg-neutral-selected`, `--field-md-size`). `pnpm tokens` writes these files, `styles/theme.generated.css` and the Storybook viewports.
