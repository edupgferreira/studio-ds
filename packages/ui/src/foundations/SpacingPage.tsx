import { cssName, layout, primitiveByName, primitiveValue, primitives, pxRem, step } from './data';
import { Cell, Code, Page, Row, Section, SubSection, Table } from './ui';

const value = (name: string) => primitiveValue(primitiveByName.get(name)!);

function Spacing() {
  const steps = primitives('Spacing/space-')
    .filter((v) => /space-\d+$/.test(v.name))
    .sort((a, b) => step(a) - step(b));
  return (
    <Section
      title="Spacing"
      subtitle="Every gap, padding and margin is a step of 4px: space-N is N × 4px. p-4, gap-4 and mx-4 all use space-4. Only steps 0 to 20 exist."
    >
      <Table head={['Token', 'Value', 'Classes', 'Step']}>
        {steps.map((v) => (
          <Row key={v.name}>
            <Cell>
              <Code>{v.name.split('/').pop()}</Code>
            </Cell>
            <Cell>{pxRem(Number(primitiveValue(v)))}</Cell>
            <Cell>
              <Code>{`p-${step(v)} gap-${step(v)}`}</Code>
            </Cell>
            <Cell>
              <div className={`doc-space-${step(v)} bg-highlight-default h-4 rounded-xs`} />
            </Cell>
          </Row>
        ))}
      </Table>
    </Section>
  );
}

const SIZE_CLASS: Record<string, string> = {
  xs: 'size-4',
  sm: 'size-5',
  md: 'size-6',
  lg: 'size-8',
  xl: 'size-10',
  '2xl': 'size-12',
  '3xl': 'size-14',
  '4xl': 'size-16',
  '5xl': 'size-20',
};

function Sizing() {
  const sizes = primitives('Sizing/size-');
  return (
    <Section
      title="Sizing"
      subtitle="Fixed widths and heights for icons, avatars and controls. They are spacing steps, so size-4 is size-xs."
    >
      <ul className="flex flex-wrap items-end gap-6">
        {sizes.map((v) => {
          const key = v.name.split('size-')[1]!;
          return (
            <li key={v.name} className="flex flex-col gap-2">
              <div
                className={`doc-size-${key} bg-highlight-subtle border-highlight-default rounded-sm border-1`}
              />
              <span className="body-xs-semibold">size-{key}</span>
              <Code>{SIZE_CLASS[key]}</Code>
              <span className="detail-xs-light text-neutral-subtle">
                {Number(primitiveValue(v))}px
              </span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Grid() {
  const modes = ['base', 'md', 'lg'] as const;
  const at = (name: string, mode: (typeof modes)[number]) => {
    const v = layout.find((x) => x.name === name)!;
    const x = v.valuesByMode[mode]!;
    return typeof x === 'object' ? Number(value(x.alias)) : Number(x);
  };
  return (
    <Section
      title="Layout grid"
      subtitle="The page grid changes at md (768px) and lg (1024px). The margin is also the side padding of the page and the NavBar, so the logo lines up with the content."
    >
      <Table head={['Layout', 'From', 'Columns', 'Gutter', 'Margin']}>
        {modes.map((m) => (
          <Row key={m}>
            <Cell>
              <span className="body-sm-semibold">{m}</span>
            </Cell>
            <Cell>{m === 'base' ? 'phones' : `${value(`Breakpoint/breakpoint-${m}`)}px`}</Cell>
            <Cell>{at('columns', m)}</Cell>
            <Cell>{at('gutter', m)}px</Cell>
            <Cell>{at('margin', m)}px</Cell>
          </Row>
        ))}
      </Table>
      <SubSection title="The grid at this width">
        <div className="bg-alt border-neutral-subtle rounded-lg border-1 py-4">
          <div className="doc-layout-grid">
            {Array.from({ length: 12 }, (_, i) => (
              <div
                key={i}
                className="bg-highlight-subtle text-highlight-default body-xs-semibold flex items-center justify-center rounded-xs"
              >
                {i + 1}
              </div>
            ))}
          </div>
        </div>
      </SubSection>
    </Section>
  );
}

function Breakpoints() {
  return (
    <>
      <Section
        title="Breakpoints"
        subtitle="A class with a prefix applies from that width up: md:p-8 is p-8 from 768px."
      >
        <Table head={['Token', 'From', 'Prefix', 'Use']}>
          {primitives('Breakpoint/').map((v) => (
            <Row key={v.name}>
              <Cell>
                <Code>{v.name.split('/').pop()}</Code>
              </Cell>
              <Cell>{Number(primitiveValue(v))}px</Cell>
              <Cell>
                <Code>{`${cssName(v).replace('--breakpoint-', '')}:`}</Code>
              </Cell>
              <Cell wrap>
                <span className="text-neutral-subtle">{v.description}</span>
              </Cell>
            </Row>
          ))}
        </Table>
      </Section>
      <Section title="Containers" subtitle="Maximum widths for dialogs, tooltips and the page.">
        <Table head={['Token', 'Value', 'Class', 'Use']}>
          {primitives('Container/').map((v) => (
            <Row key={v.name}>
              <Cell>
                <Code>{v.name.split('/').pop()}</Code>
              </Cell>
              <Cell>{pxRem(Number(primitiveValue(v)))}</Cell>
              <Cell>
                <Code>{`max-w-${cssName(v).replace('--container-', '')}`}</Code>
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

export function SpacingPage() {
  return (
    <Page
      group="Spacing"
      title="Spacing, sizing and layout"
      intro="One 4px step runs through the whole system. Spacing, sizing and the grid are all built on it."
    >
      <Spacing />
      <Sizing />
      <Grid />
      <Breakpoints />
    </Page>
  );
}
