// READ-ONLY export of the Foundations file (key wnZw8bbbrDSmkwSTbDGtl9).
// Run it with the Figma MCP `use_figma` tool. It never writes to Figma.
// Edit MODE (and COLLECTION, OFFSET, LIMIT) at the top, run it, and save `data` as the file named
// in the comment next to each mode. Steps: docs/handoff/README.md → "Refreshing the tokens".
//
// Each line of `data` is one JSON record. `bytes` and `sum` let you prove the saved copy is
// byte for byte what Figma returned: node scripts/tokens/checksum.mjs <file>.

// 'variables'    → primitive.ndjson / semantic.ndjson / layout.ndjson (one COLLECTION at a time)
// 'textStyles'   → textstyles.ndjson
// 'effectStyles' → effects.ndjson
const MODE = 'variables';
const COLLECTION = 'Primitive'; // Primitive (222) | Semantic (111) | Layout (14)
const OFFSET = 0; // Keep each call under about 15 KB: Primitive in chunks of 75, Semantic in 56 + 55.
const LIMIT = 75;

const allVars = await figma.variables.getLocalVariablesAsync();
const nameById = {};
for (const v of allVars) nameById[v.id] = v.name;

const hex = (c) => {
  const h = (n) =>
    Math.round(n * 255)
      .toString(16)
      .padStart(2, '0');
  return '#' + h(c.r) + h(c.g) + h(c.b) + (c.a !== undefined && c.a < 1 ? h(c.a) : '');
};
// Aliases become "{Collection group/name}"; colours become hex.
const val = (x) =>
  x && typeof x === 'object' && x.type === 'VARIABLE_ALIAS'
    ? '{' + nameById[x.id] + '}'
    : x && typeof x === 'object' && 'r' in x
      ? hex(x)
      : x;
// Variables bound to a style or effect, by property, as variable names.
const boundNames = (node) => {
  const out = {};
  const b = node.boundVariables || {};
  for (const k of Object.keys(b)) {
    const a = Array.isArray(b[k]) ? b[k][0] : b[k];
    if (a && a.id) out[k] = nameById[a.id];
  }
  return out;
};

let lines = [];

if (MODE === 'variables') {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const col = cols.find((c) => c.name === COLLECTION);
  for (const id of col.variableIds.slice(OFFSET, OFFSET + LIMIT)) {
    const v = await figma.variables.getVariableByIdAsync(id);
    // Values are written in the code's mode order, by name, not in Figma's column order: Figma
    // shows Layout with lg first (its default for previews), but code is mobile-first (base, md, lg).
    const ORDER = { Primitive: ['Global'], Semantic: ['Light', 'Dark'], Layout: ['base', 'md', 'lg'] }[COLLECTION];
    const modes = ORDER.map((name) => {
      const m = col.modes.find((x) => x.name === name);
      if (!m) throw new Error(`Mode "${name}" is missing from ${COLLECTION}`);
      return m;
    });
    const vals = modes.map((m) => val(v.valuesByMode[m.modeId]));
    lines.push(
      JSON.stringify([
        v.name,
        v.resolvedType,
        v.codeSyntax.WEB,
        v.scopes.join('|'),
        v.hiddenFromPublishing ? 1 : 0,
        vals.length === 1 ? vals[0] : vals,
        v.description,
      ]),
    );
  }
} else if (MODE === 'textStyles') {
  for (const s of await figma.getLocalTextStylesAsync()) {
    lines.push(
      JSON.stringify([
        s.name,
        s.fontName.family,
        s.fontName.style,
        s.fontSize,
        s.lineHeight,
        s.letterSpacing,
        s.textDecoration,
        s.textCase,
        s.paragraphSpacing,
        boundNames(s),
        s.description,
      ]),
    );
  }
} else if (MODE === 'effectStyles') {
  const effect = (e) => {
    const o = { type: e.type, visible: e.visible };
    for (const k of ['radius', 'spread', 'blendMode', 'showShadowBehindNode']) if (k in e) o[k] = e[k];
    if ('color' in e) o.color = hex(e.color);
    if ('offset' in e) o.offset = [e.offset.x, e.offset.y];
    const b = boundNames(e);
    if (Object.keys(b).length) o.bound = b;
    return o;
  };
  for (const s of await figma.getLocalEffectStylesAsync()) {
    lines.push(JSON.stringify([s.name, s.effects.map(effect), boundNames(s), s.description]));
  }
}

const data = lines.join('\n');
let sum = 5381;
for (let i = 0; i < data.length; i++) sum = ((sum * 33) ^ data.charCodeAt(i)) >>> 0;
return { mode: MODE, count: lines.length, bytes: data.length, sum, data };
