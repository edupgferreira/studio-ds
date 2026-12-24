import {
  cssName,
  colourNote,
  primitiveValue,
  primitives,
  semanticGroups,
  semanticTarget,
  primitiveByName,
  step,
  swatchClass,
  semanticClass,
  type Variable,
} from './data';
import { Cell, Code, Page, Row, Section, SubSection, Table, ThemePanel } from './ui';

// What each hue is for. The tokens that use them are on the Semantic tables below.
const ROLES = [
  {
    name: 'Neutral',
    role: 'Primary, brand',
    use: 'Surfaces, text, borders and the main buttons.',
    swatch: 'doc-swatch-neutral-light-800',
  },
  {
    name: 'Violet',
    role: 'Highlight',
    use: 'Selected states and interactive emphasis.',
    swatch: 'doc-swatch-violet-500',
  },
  {
    name: 'Orchid',
    role: 'Accent',
    use: 'Supportive colour for badges, illustration and charts.',
    swatch: 'doc-swatch-orchid-500',
  },
  {
    name: 'Blue',
    role: 'Info',
    use: 'Informational messages, status and links.',
    swatch: 'doc-swatch-blue-500',
  },
  {
    name: 'Green',
    role: 'Success',
    use: 'Positive status and confirmations.',
    swatch: 'doc-swatch-green-500',
  },
  {
    name: 'Amber',
    role: 'Warning',
    use: 'Cautions that need attention.',
    swatch: 'doc-swatch-amber-300',
  },
  {
    name: 'Red',
    role: 'Danger',
    use: 'Errors and destructive actions.',
    swatch: 'doc-swatch-red-500',
  },
];

function Swatch({ v, checker = false }: { v: Variable; checker?: boolean }) {
  const note = colourNote(v.description);
  const value = String(primitiveValue(v));
  return (
    <li className="flex w-20 flex-col gap-1">
      <div
        className={`${checker ? 'doc-checker' : ''} border-neutral-subtle size-12 overflow-hidden rounded-md border-1`}
      >
        <div className={`${swatchClass(v)} size-full`} />
      </div>
      <span className="body-xs-semibold">{step(v)}</span>
      <Code>{value}</Code>
      {note.oklch ? (
        <span className="detail-xs-light text-neutral-subtle">{note.oklch}</span>
      ) : null}
      <span className="detail-xs-light text-neutral-subtle">{note.contrast || note.role}</span>
    </li>
  );
}

function Ramp({ prefix, checker = false }: { prefix: string; checker?: boolean }) {
  const vars = primitives(prefix).sort((a, b) => step(a) - step(b));
  return (
    <ul className="flex flex-wrap gap-2">
      {vars.map((v) => (
        <Swatch key={v.name} v={v} checker={checker} />
      ))}
    </ul>
  );
}

const HUES = ['Green', 'Amber', 'Red', 'Blue', 'Violet', 'Orchid'];

function PrimitiveColours() {
  return (
    <>
      <Section
        title="Colour roles"
        subtitle="Seven hues carry the meaning. Neutral is the brand: most of the interface is Neutral, with Violet for emphasis."
      >
        <ul className="doc-cards">
          {ROLES.map((r) => (
            <li key={r.name} className="flex flex-col gap-2">
              <div className={`${r.swatch} h-10 rounded-md`} />
              <span className="body-sm-semibold">{r.name}</span>
              <span className="body-xs-semibold text-neutral-subtle">{r.role}</span>
              <span className="detail-xs-light text-neutral-subtle">{r.use}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Neutral"
        subtitle="Two scales, Light and Dark, with the same steps from 0 to 900. The step number is how dark the colour is."
      >
        <SubSection title="Light mode">
          <Ramp prefix="Color/Neutral/Light/" />
        </SubSection>
        <SubSection title="Dark mode">
          <ThemePanel theme="dark">
            <Ramp prefix="Color/Neutral/Dark/" />
          </ThemePanel>
        </SubSection>
      </Section>

      {HUES.map((hue) => (
        <Section key={hue} title={hue}>
          <Ramp prefix={`Color/${hue}/`} />
        </Section>
      ))}

      <Section
        title="Alpha"
        subtitle="Black, white and the Dark page grey at set opacities, for scrims, shadows and blur surfaces. The checkerboard shows what shows through."
      >
        <SubSection title="Black">
          <Ramp prefix="Color/Alpha/Black/" checker />
        </SubSection>
        <SubSection title="White, shown in dark mode">
          <ThemePanel theme="dark">
            <Ramp prefix="Color/Alpha/White/" checker />
          </ThemePanel>
        </SubSection>
        <SubSection title="Neutral Dark, shown in dark mode">
          <p className="body-sm-regular text-neutral-subtle">
            The Dark page grey (Neutral/Dark/0) at 8%, 64% and 92%. In Dark, Surface/Blur Subtlest,
            Surface/Blur and Surface/Blur Strong use these, so a frosted bar reads as the page, not
            as a black band.
          </p>
          <ThemePanel theme="dark">
            <Ramp prefix="Color/Alpha/Neutral Dark/" checker />
          </ThemePanel>
        </SubSection>
      </Section>
    </>
  );
}

function AliasName({ target }: { target: ReturnType<typeof semanticTarget> }) {
  if ('raw' in target) return <Code>{target.raw}</Code>;
  const v = primitiveByName.get(target.alias);
  return <Code>{v ? cssName(v).replace('--color-', '') : target.alias}</Code>;
}

function SemanticColours() {
  return (
    <>
      <Section
        title="Semantic colour"
        subtitle="Designs use these, not the primitives. Each token points at a primitive in Light and in Dark, so one class is right in both modes. The class sets a background, text, icon or border colour by its prefix."
      >
        <p className="body-sm-regular text-neutral-subtle">
          For example, <Code>bg-neutral-base</Code> is a background,{' '}
          <Code>text-neutral-subtle</Code> is text, <Code>icon-neutral-default</Code> colours an
          icon and <Code>border-neutral-strong</Code> a border.
        </p>
      </Section>
      {semanticGroups().map((group) => (
        <Section key={group.title} title={group.title}>
          <Table head={['Token', 'Class', 'Light', 'Dark', 'Use']}>
            {group.tokens.map((v) => (
              <Row key={v.name}>
                <Cell>
                  <span className="body-sm-semibold">
                    {v.name
                      .split('/')
                      .slice(group.title === 'Surface' ? 1 : 2)
                      .join(' ') || v.name}
                  </span>
                </Cell>
                <Cell>
                  <Code>{semanticClass(cssName(v))}</Code>
                </Cell>
                {(['Light', 'Dark'] as const).map((mode) => (
                  <Cell key={mode}>
                    <div className="flex items-center gap-2">
                      <div
                        data-theme={mode.toLowerCase()}
                        className="doc-checker border-neutral-subtle size-8 shrink-0 overflow-hidden rounded-sm border-1"
                      >
                        <div
                          className={`doc-swatch-${cssName(v).slice('--color-'.length)} size-full`}
                        />
                      </div>
                      <AliasName target={semanticTarget(v, mode)} />
                    </div>
                  </Cell>
                ))}
                <Cell wrap>
                  <span className="text-neutral-subtle">{v.description}</span>
                </Cell>
              </Row>
            ))}
          </Table>
        </Section>
      ))}
    </>
  );
}

export function PrimitiveColourPage() {
  return (
    <Page
      group="Primitives"
      title="Colour"
      intro="The raw palette behind the design system. You don't pick these in designs: semantic tokens point at them, so changing a primitive once updates every token that uses it."
    >
      <PrimitiveColours />
    </Page>
  );
}

export function SemanticColourPage() {
  return (
    <Page
      group="Semantic"
      title="Colour"
      intro="What the colours mean. Every token has a Light and a Dark value, shown side by side whichever theme is selected."
    >
      <SemanticColours />
    </Page>
  );
}
