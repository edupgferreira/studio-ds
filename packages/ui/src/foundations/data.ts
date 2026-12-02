// The Foundations pages read the same exported tokens the CSS is generated from, so what they show
// can't disagree with the build. Colours, widths and shadows come through the generated classes.
import variablesJson from '../../../../docs/handoff/tokens/variables.json';
import textStylesJson from '../../../../docs/handoff/tokens/text-styles.json';
import effectStylesJson from '../../../../docs/handoff/tokens/effect-styles.json';
import iconsJson from '../../../../docs/handoff/tokens/icons.json';

export type TokenValue = string | number | { alias: string };

export interface Variable {
  name: string;
  type: 'COLOR' | 'FLOAT' | 'STRING';
  codeSyntax: { WEB: string };
  scopes: string[];
  hiddenFromPublishing: boolean;
  description: string;
  valuesByMode: Record<string, TokenValue>;
}

export interface TextStyle {
  name: string;
  fontFamily: string;
  fontStyle: string;
  fontSize: number;
  lineHeight: { unit: string; value: number };
  letterSpacing: { unit: string; value: number };
  textDecoration: string;
  boundVariables: Record<string, string>;
  description: string;
}

export interface EffectStyle {
  name: string;
  effects: {
    type: string;
    radius?: number;
    spread?: number;
    color?: string;
    offset?: [number, number];
    boundVariables: Record<string, string>;
  }[];
  description: string;
}

interface Collection {
  name: string;
  modes: string[];
  variables: Variable[];
}

const collections = variablesJson.collections as unknown as Collection[];
const collection = (name: string) => collections.find((c) => c.name === name)!;

export const primitive = collection('Primitive').variables;
export const semantic = collection('Semantic').variables;
export const layout = collection('Layout').variables;
export const textStyles = textStylesJson as unknown as TextStyle[];
export const effectStyles = effectStylesJson as unknown as EffectStyle[];
export const icons = iconsJson as {
  sizes: number[];
  lucide: { name: string; component: string }[];
  custom: { name: string; component: string; description: string }[];
};

export const primitiveByName = new Map(primitive.map((v) => [v.name, v]));

/** The CSS variable of a token, from its code syntax: var(--text-xs) → --text-xs. */
export const cssName = (v: Variable) =>
  v.codeSyntax.WEB.match(/^var\((--[a-z0-9-]+)\)$/)?.[1] ?? '';

/** The single value of a Primitive variable. */
export const primitiveValue = (v: Variable) => v.valuesByMode.Global as string | number;

/** Primitive variables whose name starts with a prefix, in Figma's order. */
export const primitives = (prefix: string) => primitive.filter((v) => v.name.startsWith(prefix));

const px = (n: number) => `${Math.round(n * 1e4) / 1e4}px`;
const rem = (n: number) => `${Math.round((n / 16) * 1e4) / 1e4}rem`;
/** 16 → "16px (1rem)", as Figma's descriptions write it. */
export const pxRem = (n: number) => (n === 0 ? '0px' : `${px(n)} (${rem(n)})`);
export { px };

/** The class a text style becomes: its Figma name without the group path (body/md/md-regular → body-md-regular). */
export function typeClass(styleName: string) {
  const parts = styleName.split('/').flatMap((p) => p.split('-'));
  return parts.filter((p, i) => p !== parts[i - 1]).join('-');
}

/** The class of a Semantic colour token: --color-bg-neutral-base → bg-neutral-base, --color-text-… → text-… */
export function semanticClass(css: string) {
  const m = css.match(/^--color-(surface|bg|text|icon|border)-(.+)$/)!;
  return m[1] === 'surface' ? `bg-${m[2]}` : `${m[1]}-${m[2]}`;
}

/** The generated swatch class of a colour variable (--color-neutral-light-800 → doc-swatch-neutral-light-800). */
export const swatchClass = (v: Variable) => `doc-swatch-${cssName(v).slice('--color-'.length)}`;

/** "OKLCH 0.978 0.005 298 | 1.07:1 on white | Tint" → its three parts. */
export function colourNote(description: string) {
  const [first = '', second = '', third = ''] = description.split('|').map((s) => s.trim());
  return first.startsWith('OKLCH')
    ? { oklch: first.replace('OKLCH ', ''), contrast: second, role: third }
    : { oklch: '', contrast: '', role: [first, second].filter(Boolean).join(' · ') };
}

/** The last number in a name: Color/Violet/500 → 500. */
export const step = (v: Variable) => Number(v.name.match(/(\d+)$/)?.[1] ?? 0);

// ─── Semantic groups, in the order the tokens are written ──────────────────────────────────
const PALETTES = ['Neutral', 'Highlight', 'Accent', 'Info', 'Success', 'Warning', 'Danger'];
export const semanticGroupOrder = [
  'Surface',
  ...['Background', 'Text', 'Icon', 'Border'].flatMap((r) => PALETTES.map((p) => `${r} / ${p}`)),
];
const WORDS = [
  'Base',
  'Alt',
  'Overlay',
  'Scrim',
  'Subtlest',
  'Subtle',
  'Default',
  'Strong',
  'Selected',
  'Disabled',
];
const rank = (name: string, index: number) => {
  const last = name.split('/').pop()!;
  const hover = / Hover$/.test(last) || last === 'Hover';
  const word = last === 'Hover' ? 'Default' : hover ? last.replace(/ Hover$/, '') : last;
  const i = WORDS.indexOf(word);
  return (i >= 0 ? i : 100 + index) * 2 + (hover ? 1 : 0);
};

export function semanticGroups() {
  const groups = new Map<string, { v: Variable; rank: number }[]>();
  semantic.forEach((v, index) => {
    const [first, second] = v.name.split('/');
    const key = first === 'Surface' ? 'Surface' : `${first} / ${second}`;
    groups.set(key, [...(groups.get(key) ?? []), { v, rank: rank(v.name, index) }]);
  });
  return semanticGroupOrder
    .filter((g) => groups.has(g))
    .map((title) => ({
      title,
      tokens: groups
        .get(title)!
        .sort((a, b) => a.rank - b.rank)
        .map((x) => x.v),
    }));
}

/** The Primitive a Semantic token points at in a mode, or its raw value. */
export function semanticTarget(v: Variable, mode: 'Light' | 'Dark') {
  const value = v.valuesByMode[mode]!;
  return typeof value === 'object' ? { alias: value.alias } : { raw: String(value) };
}
