// Turns the raw Figma export (NDJSON, one record per line) into the JSON files in
// docs/handoff/tokens/. See docs/handoff/README.md → "Refreshing the tokens".
//
// Usage: node scripts/tokens/ingest.mjs <raw-dir> [out-dir]
//   <raw-dir> holds primitive.ndjson, semantic.ndjson, layout.ndjson,
//   textstyles.ndjson and effects.ndjson.
import fs from 'node:fs';
import path from 'node:path';

const [rawDir, outDir = 'docs/handoff/tokens'] = process.argv.slice(2);
if (!rawDir) {
  console.error('Usage: node scripts/tokens/ingest.mjs <raw-dir> [out-dir]');
  process.exit(1);
}

const FILE = { name: 'Studio DS – Foundations', key: 'wnZw8bbbrDSmkwSTbDGtl9' };
const COLLECTIONS = [
  { name: 'Primitive', file: 'primitive.ndjson', modes: ['Global'] },
  { name: 'Semantic', file: 'semantic.ndjson', modes: ['Light', 'Dark'] },
  { name: 'Layout', file: 'layout.ndjson', modes: ['base', 'md', 'lg'] },
];

const lines = (file) =>
  fs
    .readFileSync(path.join(rawDir, file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

// Figma returns descriptions HTML-escaped.
const unescapeHtml = (s) =>
  s
    .replaceAll('&#39;', "'")
    .replaceAll('&quot;', '"')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&amp;', '&');

// Figma stores numbers as 32-bit floats (-1.92 comes back as -1.9199999570846558).
// Four decimals keeps every real value and drops the noise.
const round = (n) => Math.round(n * 1e4) / 1e4;
const num = (n) => (typeof n === 'number' ? round(n) : n);

// "{Spacing/space-4}" is an alias to another variable.
const value = (v) => {
  if (typeof v === 'string' && /^\{.+\}$/.test(v)) return { alias: v.slice(1, -1) };
  return num(v);
};

const variables = {
  $comment:
    'Exported read-only from Figma with docs/handoff/tokens/figma-export.js. Do not edit by hand: refresh it (see docs/handoff/README.md).',
  source: { file: FILE.name, fileKey: FILE.key, exportedAt: new Date().toISOString().slice(0, 10) },
  collections: COLLECTIONS.map(({ name, file, modes }) => ({
    name,
    modes,
    variables: lines(file).map(([n, type, web, scopes, hidden, v, description]) => ({
      name: n,
      type,
      codeSyntax: { WEB: web },
      scopes: scopes ? scopes.split('|') : [],
      hiddenFromPublishing: hidden === 1,
      description: unescapeHtml(description ?? ''),
      valuesByMode: Object.fromEntries(
        modes.map((mode, i) => [mode, value(modes.length === 1 ? v : v[i])]),
      ),
    })),
  })),
};

const bound = (o) => Object.fromEntries(Object.entries(o ?? {}));
const px = (x) => ({ unit: x.unit, value: num(x.value) });

const textStyles = lines('textstyles.ndjson').map(
  ([
    name,
    family,
    style,
    size,
    lineHeight,
    letterSpacing,
    decoration,
    textCase,
    para,
    vars,
    d,
  ]) => ({
    name,
    fontFamily: family,
    fontStyle: style,
    fontSize: size,
    lineHeight: px(lineHeight),
    letterSpacing: px(letterSpacing),
    textDecoration: decoration,
    textCase,
    paragraphSpacing: para,
    boundVariables: bound(vars),
    description: unescapeHtml(d ?? ''),
  }),
);

const effectStyles = lines('effects.ndjson').map(([name, effects, vars, d]) => ({
  name,
  effects: effects.map(({ bound: b, ...e }) => ({
    ...e,
    ...(e.radius !== undefined ? { radius: num(e.radius) } : {}),
    boundVariables: bound(b),
  })),
  boundVariables: bound(vars),
  description: unescapeHtml(d ?? ''),
}));

fs.mkdirSync(outDir, { recursive: true });
const write = (file, data) =>
  fs.writeFileSync(path.join(outDir, file), JSON.stringify(data, null, 2) + '\n');
write('variables.json', variables);
write('text-styles.json', textStyles);
write('effect-styles.json', effectStyles);

const total = variables.collections.reduce((n, c) => n + c.variables.length, 0);
console.log(
  `Wrote ${total} variables, ${textStyles.length} text styles and ${effectStyles.length} effect styles to ${outDir}`,
);
