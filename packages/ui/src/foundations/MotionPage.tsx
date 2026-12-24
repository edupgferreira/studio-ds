import { useState } from 'react';
import { cssName, primitiveValue, primitives } from './data';
import { Cell, Code, Page, Row, Section, Table } from './ui';

// Real classes, written out so each is found and built.
const DURATION_CLASS = {
  fast: 'duration-fast',
  moderate: 'duration-moderate',
  slow: 'duration-slow',
  slower: 'duration-slower',
  ambient: 'duration-ambient',
} as const;
const EASE_CLASS = {
  standard: 'ease-standard',
  enter: 'ease-enter',
  exit: 'ease-exit',
  expressive: 'ease-expressive',
} as const;
type Duration = keyof typeof DURATION_CLASS;
type Ease = keyof typeof EASE_CLASS;

// `ambient` is for a decorative background only, so "Try it" doesn't offer it.
const DURATIONS = (Object.keys(DURATION_CLASS) as Duration[]).filter((d) => d !== 'ambient');
const EASES = Object.keys(EASE_CLASS) as Ease[];

const AMBIENT = [
  'One glide of duration-ambient (4800ms) with ease-expressive as the page opens, then it stays in its new place.',
  'After each glide it rests for at least delay-ambient (3000ms). Coming back sooner doesn’t start another, so two glides never run together.',
  'It glides again only when people scroll away and come back, never on a timer. Each glide ends within 5 seconds, so WCAG 2.2.2 doesn’t ask for a pause button.',
  'Decorative only: one per page, behind the content and hidden from screen readers (aria-hidden). Text on top keeps 4.5:1 wherever the background rests or passes.',
  'Move and scale only, in percentages of the shape’s own size, so it works at every width.',
  'Reduced motion: it doesn’t move at all.',
];

/** A plain button in the system's tokens, until the Button component exists. */
function Choice({
  pressed,
  onPress,
  children,
}: {
  pressed: boolean;
  onPress: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onPress}
      className={`${pressed ? 'bg-neutral-strong text-neutral-inverse' : 'bg-neutral-subtle text-neutral-default hover:bg-neutral-subtle-hover'} body-sm-semibold data-focus-visible:focus-ring-edge focus-visible:focus-ring-edge h-8 rounded-sm px-3 transition-colors duration-fast ease-standard`}
    >
      {children}
    </button>
  );
}

function Demo() {
  const [duration, setDuration] = useState<Duration>('moderate');
  const [ease, setEase] = useState<Ease>('standard');
  const [moved, setMoved] = useState(false);
  return (
    <Section
      title="Try it"
      subtitle="Pick a duration and a curve, then move the square. It moves one spacing step (space-20) and changes colour. With Reduce motion on, it only changes colour."
    >
      <div className="flex flex-col gap-4">
        <div role="group" aria-label="Duration" className="flex flex-wrap items-center gap-2">
          <span className="body-sm-semibold text-neutral-subtle w-20">Duration</span>
          {DURATIONS.map((d) => (
            <Choice key={d} pressed={duration === d} onPress={() => setDuration(d)}>
              {d}
            </Choice>
          ))}
        </div>
        <div role="group" aria-label="Easing" className="flex flex-wrap items-center gap-2">
          <span className="body-sm-semibold text-neutral-subtle w-20">Easing</span>
          {EASES.map((e) => (
            <Choice key={e} pressed={ease === e} onPress={() => setEase(e)}>
              {e}
            </Choice>
          ))}
        </div>
        <div className="bg-alt border-neutral-subtle max-w-xs rounded-lg border-1 p-4">
          <div
            data-moved={moved}
            className={`${DURATION_CLASS[duration]} ${EASE_CLASS[ease]} ${moved ? 'bg-highlight-default motion-safe:translate-x-20' : 'bg-neutral-strong'} size-10 rounded-md transition`}
          />
        </div>
        <div className="flex items-center gap-4">
          <Choice pressed={false} onPress={() => setMoved((m) => !m)}>
            {moved ? 'Move back' : 'Move'}
          </Choice>
          <span className="body-sm-regular text-neutral-subtle">
            <Code>{`${DURATION_CLASS[duration]} ${EASE_CLASS[ease]}`}</Code>
          </span>
        </div>
      </div>
    </Section>
  );
}

function Tokens() {
  return (
    <>
      <Section
        title="Duration"
        subtitle="How long a change takes. Small changes are quick and big surfaces take a little longer. Nothing in the interface goes over 400ms; duration-ambient is only for a decorative background."
      >
        <Table head={['Token', 'Value', 'Class', 'Use it for']}>
          {primitives('Duration/').map((v) => (
            <Row key={v.name}>
              <Cell>
                <Code>{v.name.split('/').pop()}</Code>
              </Cell>
              <Cell>{Number(primitiveValue(v))}ms</Cell>
              <Cell>
                <Code>{DURATION_CLASS[cssName(v).replace('--duration-', '') as Duration]}</Code>
              </Cell>
              <Cell wrap>
                <span className="text-neutral-subtle">
                  {v.description.replace(/^\d+ms\. /, '')}
                </span>
              </Cell>
            </Row>
          ))}
        </Table>
      </Section>
      <Section
        title="Easing"
        subtitle="How it moves. Three curves cover the interface; the fourth is kept for rare portfolio moments and never used in components."
      >
        <Table head={['Token', 'Curve', 'Class', 'Use it for']}>
          {primitives('Easing/').map((v) => (
            <Row key={v.name}>
              <Cell>
                <Code>{v.name.split('/').pop()}</Code>
              </Cell>
              <Cell>
                <Code>{String(primitiveValue(v))}</Code>
              </Cell>
              <Cell>
                <Code>{EASE_CLASS[cssName(v).replace('--ease-', '') as Ease]}</Code>
              </Cell>
              <Cell wrap>
                <span className="text-neutral-subtle">{v.description}</span>
              </Cell>
            </Row>
          ))}
        </Table>
      </Section>
      <Section
        title="Delay"
        subtitle="One delay for tooltips, and one for the rest between a decorative background’s glides. Everything else starts the moment people act."
      >
        <Table head={['Token', 'Value', 'Class', 'Why']}>
          {primitives('Delay/').map((v) => (
            <Row key={v.name}>
              <Cell>
                <Code>{v.name.split('/').pop()}</Code>
              </Cell>
              <Cell>{Number(primitiveValue(v))}ms</Cell>
              <Cell>
                <Code>{cssName(v).slice(2)}</Code>
              </Cell>
              <Cell wrap>
                <span className="text-neutral-subtle">
                  {v.description.replace(/^\d+ms (?!of )/, '')}
                </span>
              </Cell>
            </Row>
          ))}
        </Table>
      </Section>
      {/* The text of Figma's Motion page, node 1054:241. */}
      <Section title="Ambient background">
        <ul className="flex max-w-xl flex-col gap-2">
          {AMBIENT.map((note) => (
            <li key={note} className="body-sm-regular text-neutral-subtle">
              • {note}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

export function MotionPage() {
  return (
    <Page
      group="Primitives"
      title="Motion"
      intro="Motion tokens set how long a change takes, how it moves and when it starts. Under Reduce motion every duration becomes duration-fast, and movement is left out (motion-safe:)."
    >
      <Demo />
      <Tokens />
    </Page>
  );
}
