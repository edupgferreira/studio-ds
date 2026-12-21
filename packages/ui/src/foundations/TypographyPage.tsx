import {
  cssName,
  layout,
  primitive,
  primitiveValue,
  primitives,
  px,
  pxRem,
  textStyles,
  typeClass,
  type TextStyle,
} from './data';
import { Cell, Code, Page, Row, Section, Table } from './ui';

const SAMPLE = 'The quick brown fox jumps gracefully over the lazy sleeping dog nearby';

const GROUPS = [
  {
    key: 'display',
    title: 'Display',
    note: 'Familjen Grotesk SemiBold. 32, 40 and 48px from md (768px); each steps down one size on phones, to 28, 32 and 40px.',
  },
  { key: 'heading', title: 'Heading', note: 'Aileron, Bold or SemiBold.' },
  { key: 'body', title: 'Body', note: 'Aileron, the text of the interface.' },
  {
    key: 'field',
    title: 'Field',
    note: 'Text inside Input, Select and Autocomplete. 16px on phones so iOS Safari never zooms, 14px from md.',
  },
  { key: 'detail', title: 'Detail', note: 'Aileron Light, for quiet supporting text.' },
  { key: 'link', title: 'Link', note: 'Underlined, in Text/Info/Default (text-info-default).' },
  { key: 'code', title: 'Code', note: 'Source Code Pro, for code and token names.' },
];

const group = (key: string) => textStyles.filter((s) => s.name.startsWith(`${key}/`));

function Sample({ textStyle }: { textStyle: TextStyle }) {
  const link = textStyle.name.startsWith('link/');
  return (
    <li className="flex flex-col gap-1 md:flex-row md:items-baseline md:gap-6">
      <span className="md:w-xs shrink-0">
        <Code>{textStyle.name}</Code>
      </span>
      <span className={`${typeClass(textStyle.name)} ${link ? 'text-info-default' : ''} min-w-0`}>
        {SAMPLE}
      </span>
    </li>
  );
}

function Overview() {
  return (
    <>
      {GROUPS.map((g) => (
        <Section key={g.key} title={g.title} subtitle={g.note}>
          <ul className="flex flex-col gap-4">
            {group(g.key).map((s) => (
              <Sample key={s.name} textStyle={s} />
            ))}
          </ul>
        </Section>
      ))}
    </>
  );
}

function Families() {
  const families = primitives('Typography/Font family/');
  return (
    <Section
      title="Fonts"
      subtitle="Three families. Aileron does nearly everything, Familjen Grotesk is only for display titles, 28px and up on phones and 32px and up from md, Source Code Pro is for code."
    >
      <ul className="doc-cards">
        {families.map((v) => {
          const cls = `font-${cssName(v).replace('--font-', '')}`;
          return (
            <li
              key={v.name}
              className="border-neutral-subtle flex flex-col gap-2 rounded-lg border-1 p-4"
            >
              <span className={`${cls} heading-2xl-semibold`}>Aa Bb Cc 123</span>
              <span className="body-sm-semibold">{String(primitiveValue(v))}</span>
              <span className="body-sm-regular text-neutral-subtle">
                {v.description.split('. ').slice(1, 2).join('')}
              </span>
              <Code>{cls}</Code>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

const rowFor = (v: (typeof primitive)[number], cls: string) => (
  <Row key={v.name}>
    <Cell>
      <Code>{v.name.split('/').pop()}</Code>
    </Cell>
    <Cell>{pxRem(Number(primitiveValue(v)))}</Cell>
    <Cell>
      <Code>{cls}</Code>
    </Cell>
    <Cell wrap>
      <span className="text-neutral-subtle">{v.description}</span>
    </Cell>
  </Row>
);

function Scales() {
  return (
    <>
      <Section
        title="Font size"
        subtitle="Sizes pair with a line height of the same name, as the text styles do."
      >
        <Table head={['Token', 'Value', 'Class', 'Use']}>
          {primitives('Typography/Font size/').map((v) =>
            rowFor(v, `text-${cssName(v).replace('--text-', '')}`),
          )}
        </Table>
      </Section>
      <Section title="Line height">
        <Table head={['Token', 'Value', 'Class', 'Use']}>
          {primitives('Typography/Line height/').map((v) =>
            rowFor(v, `leading-${cssName(v).replace('--leading-', '')}`),
          )}
        </Table>
      </Section>
      <Section
        title="Letter spacing"
        subtitle="Each step is matched to the size it belongs to, so don't reuse a step at another size."
      >
        <Table head={['Token', 'Value', 'Class', 'Use']}>
          {primitives('Typography/Letter spacing/').map((v) => (
            <Row key={v.name}>
              <Cell>
                <Code>{v.name.split('/').pop()}</Code>
              </Cell>
              <Cell>{px(Number(primitiveValue(v)))}</Cell>
              <Cell>
                <Code>{`tracking-${cssName(v).replace('--tracking-', '')}`}</Code>
              </Cell>
              <Cell wrap>
                <span className="text-neutral-subtle">{v.description}</span>
              </Cell>
            </Row>
          ))}
        </Table>
      </Section>
    </>
  );
}

const sizeAtMode = (
  style: TextStyle,
  prop: 'fontSize' | 'lineHeight' | 'letterSpacing',
  mode: string,
) => {
  const name = style.boundVariables[prop]!;
  const v = [...primitive, ...layout].find((x) => x.name === name)!;
  const value = v.valuesByMode[mode] ?? v.valuesByMode.Global!;
  if (typeof value === 'object')
    return Number(primitive.find((p) => p.name === value.alias)!.valuesByMode.Global);
  return Number(value);
};

function Specs() {
  return (
    <Section
      title="Text styles"
      subtitle="Every style, with the class that applies it. display and field change size at md (768px): the class does it by itself."
    >
      <Table
        head={[
          'Style',
          'Class',
          'Font',
          'Size / line, phone',
          'Size / line, md and up',
          'Letter spacing',
        ]}
      >
        {textStyles.map((s) => {
          // Responsive means the Layout variable differs between base and md, not just that it
          // comes from Layout, so a style that never changes would say "the same".
          const responsive = (['fontSize', 'lineHeight', 'letterSpacing'] as const).some(
            (p) => sizeAtMode(s, p, 'base') !== sizeAtMode(s, p, 'md'),
          );
          const at = (mode: string) =>
            `${sizeAtMode(s, 'fontSize', mode)} / ${sizeAtMode(s, 'lineHeight', mode)}`;
          return (
            <Row key={s.name}>
              <Cell>
                <Code>{s.name}</Code>
              </Cell>
              <Cell>
                <Code>{typeClass(s.name)}</Code>
              </Cell>
              <Cell>
                {s.fontFamily} {s.fontStyle}
              </Cell>
              <Cell>{at('base')}</Cell>
              <Cell>{responsive ? at('md') : 'the same'}</Cell>
              <Cell>
                {pxRem(sizeAtMode(s, 'letterSpacing', 'base'))}
                {responsive &&
                sizeAtMode(s, 'letterSpacing', 'base') !== sizeAtMode(s, 'letterSpacing', 'md')
                  ? ` → ${pxRem(sizeAtMode(s, 'letterSpacing', 'md'))}`
                  : ''}
              </Cell>
            </Row>
          );
        })}
      </Table>
    </Section>
  );
}

export function TypographyOverviewPage() {
  return (
    <Page
      group="Typography"
      title="Overview"
      intro="Every text style, set in its own class. Resize the window or use the viewport toolbar to see display and field change size at md."
    >
      <Overview />
    </Page>
  );
}

export function TypographySpecsPage() {
  return (
    <Page
      group="Typography"
      title="Specs"
      intro="The fonts, the scales behind the text styles, and the numbers for each style."
    >
      <Families />
      <Scales />
      <Specs />
    </Page>
  );
}
