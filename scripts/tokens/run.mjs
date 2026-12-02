// `pnpm tokens`: builds every file generated from the Figma export.
//
//   tokens/primitive.css, semantic.css, layout.css   (build.mjs)
//   tokens/effects.css, styles/theme.generated.css, .storybook/viewports.generated.ts   (theme.mjs)
//   foundations/doc.generated.css, icons.generated.ts, .storybook/storybook.generated.css   (foundations.mjs)
//
// Change Figma, refresh the export (docs/handoff/README.md), then run this.
import fs from 'node:fs';
import path from 'node:path';
import { buildCss } from './build.mjs';
import { buildTheme } from './theme.mjs';
import { buildFoundations } from './foundations.mjs';

export const root = path.resolve(import.meta.dirname, '../..');
const readJson = (file) =>
  JSON.parse(fs.readFileSync(path.join(root, 'docs/handoff/tokens', file), 'utf8'));

// Every generated file, as { path from the repo root: contents }.
export function buildAll() {
  const data = readJson('variables.json');
  const tokens = Object.fromEntries(
    Object.entries(buildCss(data)).map(([file, css]) => [`packages/ui/src/tokens/${file}`, css]),
  );
  const textStyles = readJson('text-styles.json');
  return {
    ...tokens,
    ...buildTheme(data, textStyles, readJson('effect-styles.json')),
    ...buildFoundations(data, textStyles, readJson('icons.json')),
  };
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  for (const [file, text] of Object.entries(buildAll())) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
    console.log(`Wrote ${file} (${text.split('\n').length - 1} lines)`);
  }
}
