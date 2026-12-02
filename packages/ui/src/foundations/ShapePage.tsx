import { cssName, primitiveValue, primitives } from './data';
import { Cell, Code, Page, Row, Section, Table } from './ui';

// Real classes, written out so each is found and built.
const RADIUS_CLASS: Record<string, string> = {
  none: 'rounded-none',
  xs: 'rounded-xs',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
};
const BORDER_CLASS: Record<number, string> = { 1: 'border-1', 2: 'border-2', 4: 'border-4' };

function Radius() {
  return (
    <Section
      title="Border radius"
      subtitle="The corner of every control and surface. Use the one that matches the control's size, as the components do."
    >
      <ul className="flex flex-wrap items-end gap-6">
        {primitives('Border radius/').map((v) => {
          const key = cssName(v).replace('--radius-', '');
          return (
            <li key={v.name} className="flex flex-col gap-2">
              <div
                className={`${RADIUS_CLASS[key]} bg-neutral-subtle border-neutral-strong size-16 border-1`}
              />
              <span className="body-xs-semibold">radius-{key}</span>
              <Code>{RADIUS_CLASS[key]}</Code>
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

function BorderWidth() {
  return (
    <Section
      title="Border width"
      subtitle="Three widths. The line of a control is 1px; the FocusRing's halo is 4px."
    >
      <Table head={['Token', 'Value', 'Class', 'Sample']}>
        {primitives('Border width/').map((v) => {
          const n = Number(primitiveValue(v));
          return (
            <Row key={v.name}>
              <Cell>
                <Code>{v.name.split('/').pop()}</Code>
              </Cell>
              <Cell>{n}px</Cell>
              <Cell>
                <Code>{BORDER_CLASS[n]}</Code>
              </Cell>
              <Cell>
                <div
                  className={`${BORDER_CLASS[n]} border-neutral-strong bg-neutral-subtlest rounded-md w-20 h-8`}
                />
              </Cell>
            </Row>
          );
        })}
      </Table>
    </Section>
  );
}

export function ShapePage() {
  return (
    <Page
      group="Primitives"
      title="Radius and border"
      intro="The corners and lines that give controls and surfaces their shape."
    >
      <Radius />
      <BorderWidth />
    </Page>
  );
}
