import { cssName, effectStyles, primitives, primitiveValue, type EffectStyle } from './data';
import { Cell, Code, Page, Row, Section, SubSection, Table, ThemePanel } from './ui';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
// Real classes, written out so each is found and built.
const SHADOW_CLASS = {
  xs: 'shadow-xs',
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg',
  xl: 'shadow-xl',
} as const;
const BLUR_CLASS = {
  bar: 'blur-bar',
  raised: 'blur-raised',
  floating: 'blur-floating',
  scrim: 'blur-scrim',
} as const;
const BLURS = ['bar', 'raised', 'floating', 'scrim'] as const;

const rgba = (hex: string) => {
  const n = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  const a = hex.length === 9 ? n(7) / 255 : 1;
  return { colour: hex.slice(0, 7), alpha: Math.round(a * 100) / 100 };
};

/** One line per layer, top layer first, as the CSS lists them (Figma lists them bottom to top). */
function layers(style: EffectStyle) {
  return style.effects
    .filter((e) => e.type === 'DROP_SHADOW')
    .map((e) => {
      const c = rgba(e.color!);
      const name = e.boundVariables.color?.split('/').slice(-2).join(' ');
      return `${e.offset![0]}px ${e.offset![1]}px ${e.radius}px ${e.spread}px · ${name} (${c.alpha})`;
    })
    .reverse();
}

const style = (name: string) => effectStyles.find((s) => s.name === name)!;

function Shadows({ mode }: { mode: 'light' | 'dark' }) {
  return (
    <ul className="doc-cards">
      {SIZES.map((size) => (
        <li key={size} className="flex flex-col gap-3 p-4">
          <div
            className={`${SHADOW_CLASS[size]} bg-overlay border-neutral-subtle size-16 rounded-lg border-1`}
          />
          <Code>{SHADOW_CLASS[size]}</Code>
          <ul className="flex flex-col gap-1">
            {layers(style(`shadows/${mode}/${size}`)).map((l) => (
              <li key={l} className="detail-xs-light text-neutral-subtle">
                {l}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

function Blurs({ mode }: { mode: 'light' | 'dark' }) {
  return (
    <ul className="doc-cards">
      {BLURS.map((name) => {
        const s = style(`blur/${mode}/${name}`);
        const blur = s.effects.find((e) => e.type === 'BACKGROUND_BLUR')!;
        const shadowLayers = layers(s);
        const shadowSize = SIZES.find(
          (z) => layers(style(`shadows/${mode}/${z}`)).join() === shadowLayers.join(),
        );
        return (
          <li key={name} className="flex flex-col gap-3 p-4">
            <div className="bg-highlight-default relative size-20 overflow-hidden rounded-md">
              <div className="bg-accent-default absolute top-2 right-2 size-8 rounded-full" />
              <div
                className={`${BLUR_CLASS[name]} ${name === 'scrim' ? 'bg-scrim' : 'bg-blur'} border-neutral-blur absolute top-4 left-4 size-10 rounded-sm border-1`}
              />
            </div>
            <Code>{BLUR_CLASS[name]}</Code>
            <span className="detail-xs-light text-neutral-subtle">
              Background blur {(blur.radius ?? 0) / 2}px (
              {blur.boundVariables.radius?.split('/').pop()})
            </span>
            <span className="detail-xs-light text-neutral-subtle">
              Shadow: {shadowSize ? SHADOW_CLASS[shadowSize] : 'none'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function EffectsPage() {
  return (
    <Page
      group="Primitives"
      title="Effects"
      intro="Shadows for elevation, and blur for frosted surfaces. The same class works in Light and Dark: the shadow's strength changes with the theme."
    >
      <Section
        title="Shadows"
        subtitle="Five steps of elevation. Each is two layers: a tight one for the edge and a soft one for the depth."
      >
        <SubSection title="Light mode">
          <ThemePanel theme="light">
            <Shadows mode="light" />
          </ThemePanel>
        </SubSection>
        <SubSection title="Dark mode">
          <ThemePanel theme="dark">
            <Shadows mode="dark" />
          </ThemePanel>
        </SubSection>
      </Section>
      <Section
        title="Blur"
        subtitle="A frosted surface has three parts: a blur class, a surface colour (bg-blur, bg-blur-strong) and a border (border-neutral-blur). The NavBar uses blur-bar without that border: bg-blur-subtlest at rest, so the page shows through, and bg-blur-strong once the page scrolls or its menu is open (with a bottom line only when scrolled). Figma shows the blur twice as large as the CSS value. blur-scrim is the exception: it goes with bg-scrim, behind a Dialog or BottomSheet. Under prefers-reduced-transparency every blur turns off, bg-blur and bg-blur-strong become Surface/Base, bg-blur-subtlest keeps its faint fill, and the scrim keeps its dim."
      >
        <SubSection title="Light mode">
          <ThemePanel theme="light">
            <Blurs mode="light" />
          </ThemePanel>
        </SubSection>
        <SubSection title="Dark mode">
          <ThemePanel theme="dark">
            <Blurs mode="dark" />
          </ThemePanel>
        </SubSection>
      </Section>
      <Section
        title="Opacity and z-index"
        subtitle="Two opacities and five layers, and no others. See-through colours are colour tokens (the Alpha primitives, Surface/Blur), never opacity. The z-index layers are code only: Figma uses layer order."
      >
        <Table head={['Token', 'Value', 'Class', 'Use it for']}>
          {[...primitives('Opacity/'), ...primitives('Z-index/')].map((v) => {
            const isOpacity = v.name.startsWith('Opacity/');
            return (
              <Row key={v.name}>
                <Cell>
                  <Code>{v.name.split('/').pop()}</Code>
                </Cell>
                <Cell>
                  {primitiveValue(v)}
                  {isOpacity ? '%' : ''}
                </Cell>
                <Cell>
                  <Code>{cssName(v).slice(2)}</Code>
                </Cell>
                <Cell wrap>
                  <span className="text-neutral-subtle">
                    {v.description
                      .replace(/^\d+%?\. /, '')
                      .replace(/ (Code only: .*)? ?Tailwind: .*$/, '')}
                  </span>
                </Cell>
              </Row>
            );
          })}
        </Table>
      </Section>
    </Page>
  );
}
