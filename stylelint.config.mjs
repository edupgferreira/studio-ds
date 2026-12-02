// Stylelint for hand-written CSS: the strict-token rule from CLAUDE.md.
// In packages/ui/src/styles, only var(--…) tokens carry values: no raw length, colour, time or
// curve. Generated files (tokens, *.generated.css) are the only place raw values live.
//
// The few values Figma's docs allow (the focus ring's 2px gap, the Spinner's turn) are marked
// in place with a stylelint-disable comment that says why.
export default {
  reportNeedlessDisables: true,
  ignoreFiles: [
    '**/node_modules/**',
    '**/dist/**',
    '**/storybook-static/**',
    '**/*.generated.css',
    // The tokens are where the raw values live.
    '**/tokens/**',
  ],
  rules: {
    'declaration-property-value-disallowed-list': [
      {
        // Raw lengths. 0 and percentages are fine.
        '/.*/': [
          '/(^|[^\\w-])-?\\d*\\.?\\d+(px|rem|em|ch|ex|lh|rlh|vw|vh|vmin|vmax|dvh|svh|lvh|pt|pc|cm|mm|in|q)\\b/i',
          // Raw colours.
          '/#[0-9a-f]{3,8}\\b/i',
          '/\\b(rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix)\\(/i',
          // (Only standalone keywords: not the red in var(--color-red-500).)
          '/(?<![\\w-])(white|black|red|green|blue|gray|grey|orange|yellow|purple|pink|violet|indigo|cyan|magenta)(?![\\w-])/i',
          // Raw durations and curves.
          '/(^|[^\\w-])\\d*\\.?\\d+m?s\\b/i',
          '/\\bcubic-bezier\\(/i',
          '/(?<![\\w-])(ease|ease-in|ease-out|ease-in-out|linear)(?![\\w(-])/i',
        ],
      },
    ],
  },
};
