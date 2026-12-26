import type { ReactNode } from 'react';
import { Link } from 'react-aria-components';
import { ArrowRight, CircleCheck, ExternalLink, Pencil, Tags, Users } from 'lucide-react';
import { Divider } from '../components/Divider';
import { Logo } from '../components/Logo';
import { buttonLook } from '../components/Button/Button';
import type { IconComponent } from '../utils/icon';
import { cx } from '../utils/cx';
import { layout, primitive, semantic } from './data';
import './docs.css';

// The Introduction: the first page people see. Docs only: not exported from @studio/ui.
// The numbers below are worked out at build time, so the page can't drift from the code.

const LINKEDIN = 'https://www.linkedin.com/in/eduardo-pg-ferreira/';
const GITHUB = 'https://github.com/edupgferreira/studio-ds';
// The portfolio's address. Until the site exists it shows the redirect to this Storybook.
const PORTFOLIO = 'https://edupgferreira.com/';
const EMAIL = 'eduardopgferreira@gmail.com';

const tokenCount = primitive.length + semantic.length + layout.length;
const componentCount = Object.keys(import.meta.glob('../components/*/*.stories.tsx')).length;

// One card look for every card on the page; the interactive ones add the hover fill.
// Figma draws these borders inside the box, so they never change its size: a ::before draws them.
const inside =
  'relative before:pointer-events-none before:absolute before:inset-0 before:rounded-md before:border';
const cardBox = inside + ' before:border-neutral-subtle bg-base flex flex-col rounded-md';
const card = cardBox + ' gap-2 p-4';
const cardLink =
  cardBox +
  ' gap-1 p-4 hover-fade hover:bg-highlight-subtlest active:bg-highlight-subtlest-hover' +
  ' data-focus-visible:focus-ring-edge';
const highlightBox =
  inside +
  ' before:border-highlight-default flex flex-col gap-4 rounded-md bg-highlight-subtlest p-4';
const inlineLink =
  'link-sm-semibold text-info-default data-hovered:text-info-hover data-focus-visible:focus-ring-edge ' +
  'inline-flex items-center gap-1 rounded-xs outline-none hover-fade';

function NewTab() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

/** An inline link to another site: opens in a new tab and ends with a small external-link icon. */
function Outside({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" className={inlineLink}>
      {children}
      <NewTab />
      <ExternalLink aria-hidden className="size-4" />
    </Link>
  );
}

/**
 * A link that looks like a Button: React Aria's Link (an <a>, never a button inside a link) with
 * Button's own classes from `buttonLook`.
 */
function LinkButton({
  href,
  variant,
  label,
  iconBefore: IconBefore,
  iconAfter: IconAfter,
  external = false,
}: {
  href: string;
  variant: 'primary' | 'secondary' | 'highlight';
  label: string;
  iconBefore?: IconComponent;
  iconAfter?: IconComponent;
  external?: boolean;
}) {
  const props = external
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : href.startsWith('./') || href.startsWith('../')
      ? { target: '_top' }
      : {};
  return (
    <Link
      href={href}
      {...props}
      className={cx(
        buttonLook.base,
        buttonLook.variants[variant],
        buttonLook.sizes.md,
        'no-underline',
      )}
    >
      <span className={cx('inline-flex items-center', buttonLook.gaps.md)}>
        {IconBefore && <IconBefore aria-hidden className={buttonLook.iconBeforeSize.md} />}
        <span>{label}</span>
        {external && <NewTab />}
        {IconAfter && <IconAfter aria-hidden className="size-4" />}
      </span>
    </Link>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="flex flex-col">
      <span className="heading-2xl-bold text-neutral-default">{value}</span>
      <span className="body-sm-regular text-neutral-subtlest">{label}</span>
    </div>
  );
}

function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="heading-xl-semibold text-neutral-default">{title}</h2>
        {intro && <p className="body-md-regular text-neutral-subtle max-w-page">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

function InfoCard({
  icon: Icon,
  title,
  children,
}: {
  icon: IconComponent;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className={card}>
      <Icon aria-hidden className="size-5 icon-highlight-default" />
      <h3 className="body-md-bold text-neutral-default">{title}</h3>
      <p className="body-sm-regular text-neutral-subtle">{children}</p>
    </div>
  );
}

const made = [
  {
    icon: Pencil,
    title: 'Figma is the source of truth.',
    text: 'Tokens, components and their specs are designed in Figma first. The code reads them from there and never invents a value.',
  },
  {
    icon: Tags,
    title: 'Every value is a token.',
    text: 'Colour, type, space, radius, effects and motion all come from tokens. Tailwind’s defaults are removed: if a token doesn’t exist, neither does the class.',
  },
  {
    icon: CircleCheck,
    title: 'Design and code match.',
    text: 'Every component is tested against its Figma values in a real browser, in Light and Dark, with automatic accessibility checks.',
  },
  {
    icon: Users,
    title: 'Accessible by design.',
    text: 'Keyboard, focus and screen-reader behaviour come from React Aria, and every text colour meets WCAG AA contrast.',
  },
];

const stack = [
  ['Figma', 'design, tokens and component specs, the source of truth'],
  ['React and TypeScript', 'the components'],
  ['React Aria Components', 'keyboard, focus and screen-reader behaviour'],
  ['Tailwind CSS v4', 'styling, limited to tokens generated from Figma'],
  ['Lucide', 'icons'],
  ['Storybook', 'these docs, with visual and accessibility checks'],
  ['Claude Code', 'implementation, from the Figma files and the decision log'],
] as const;

const foundations = [
  [
    'foundations-colour--semantic',
    'Colour',
    'The primitive palette, and the semantic tokens with their Light and Dark values.',
  ],
  [
    'foundations-typography--overview',
    'Typography',
    'Every text style in its own class, the fonts and the scales.',
  ],
  [
    'foundations-spacing--overview',
    'Spacing',
    'One 4px step for spacing and sizing, the layout grid, breakpoints and containers.',
  ],
  [
    'foundations-radius-and-border--overview',
    'Radius and border',
    'Corner radii and border widths.',
  ],
  ['foundations-effects--overview', 'Effects', 'Shadows, blur, opacity and z-index.'],
  ['foundations-motion--overview', 'Motion', 'Durations and easing, with a live demo.'],
  ['foundations-icons--library', 'Icons', 'The Lucide library, plus the custom Pix icon.'],
] as const;

// One card per component docs page. A check compares this list with the component stories.
const components = [
  ['button', 'Button', 'Triggers an action.'],
  ['iconbutton', 'IconButton', 'An icon-only button, which can be selected.'],
  ['closebutton', 'CloseButton', 'Clears a field or closes a surface.'],
  ['navbaritem', 'NavBarItem', 'One link in the NavBar.'],
  ['logo', 'Logo', 'The logo mark, in five sizes.'],
  ['avatar', 'Avatar', 'Shows who a person is: photo, initials or icon.'],
  ['menu', 'Menu', 'A floating list of actions.'],
  ['menuitem', 'MenuItem', 'One action or choice in a Menu.'],
  ['menusectionheader', 'MenuSectionHeader', 'Names a group of items in a Menu.'],
  ['menumessage', 'MenuMessage', 'No results, or still loading.'],
  ['tooltip', 'Tooltip', 'A short label on hover or focus.'],
  ['dialog', 'Dialog', 'Asks for a decision on top of the page.'],
  ['bottomsheet', 'BottomSheet', 'Slides up for actions, or a Dialog on phones.'],
  ['navbar', 'NavBar', 'The sticky top bar: logo, links and actions.'],
  ['input', 'Input', 'A single-line text field, clearable or with an icon.'],
  [
    'checkbox',
    'Checkbox',
    'A box that can be checked, unchecked or indeterminate, alone or in a CheckboxGroup.',
  ],
  ['radio', 'Radio', 'One choice out of a RadioGroup.'],
  ['switch', 'Switch', 'Turns a single setting on or off straight away.'],
  [
    'segmentedcontrol',
    'SegmentedControl',
    'Two to five related options where exactly one is active.',
  ],
  ['select', 'Select', 'Choose one option, or several, from a list.'],
  ['autocomplete', 'Autocomplete', 'A text field that suggests matches as people type.'],
  [
    'themebutton',
    'ThemeButton',
    'Switches the page between Light and Dark, and remembers the choice.',
  ],
  ['tag', 'Tag', 'A small label for a status or a category.'],
  ['divider', 'Divider', 'Separates content into clear groups.'],
  ['spinner', 'Spinner', 'Shows that something is loading.'],
] as const;

function DocCard({ href, title, text }: { href: string; title: string; text: string }) {
  return (
    <Link href={href} target="_top" className={cardLink + ' no-underline outline-none'}>
      <span className="body-md-bold text-neutral-default">{title}</span>
      <span className="body-sm-regular text-neutral-subtle">{text}</span>
    </Link>
  );
}

export function IntroductionPage() {
  return (
    <div className="sb-unstyled -mx-5 flex flex-col gap-12 md:mx-0 lg:gap-10">
      <header className="flex flex-col gap-6 pb-4">
        <div className="flex flex-col gap-3">
          <Logo size="2xl" />
          <p className="body-sm-regular text-neutral-subtle">Edu Ferreira Studio · Design system</p>
        </div>
        <h1 className="display-md-semibold text-neutral-default">Studio Design System</h1>
        <p className="heading-lg-semibold text-neutral-subtlest max-w-lg">
          The design system behind my portfolio. Every token and component crafted in Figma, then
          built in React with Claude Code, value for value.
        </p>
        <p className="body-sm-regular text-neutral-subtle flex flex-wrap items-center gap-x-4 gap-y-1 md:gap-x-2">
          <span>By Eduardo Ferreira, Product Designer</span>
          <Outside href={LINKEDIN}>LinkedIn</Outside>
        </p>
        <div className="flex flex-wrap gap-3">
          <LinkButton
            variant="primary"
            href={PORTFOLIO}
            label="See portfolio"
            iconAfter={ArrowRight}
            external
          />
          <LinkButton
            variant="secondary"
            href="./?path=/story/foundations-colour--semantic"
            label="Explore foundations"
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 pt-2">
          <Stat value={tokenCount} label="tokens" />
          <div className="hidden h-10 md:block">
            <Divider orientation="vertical" size="md" decorative />
          </div>
          <Stat value={componentCount} label="components" />
          <div className="hidden h-10 md:block">
            <Divider orientation="vertical" size="md" decorative />
          </div>
          <Stat value={2} label="themes" />
          <div className="hidden h-10 md:block">
            <Divider orientation="vertical" size="md" decorative />
          </div>
          <Stat value={3} label="breakpoints" />
        </div>
      </header>

      <Section title="How it’s made">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {made.map((m) => (
            <InfoCard key={m.title} icon={m.icon} title={m.title}>
              {m.text}
            </InfoCard>
          ))}
        </div>
      </Section>

      <Section title="A designer’s case study">
        <div className={highlightBox}>
          <p className="body-md-regular text-neutral-default">
            I’m a Product Designer, and handoff is the part of the job I invest in most. This system
            puts it to the test: I made every design and product decision, from the tokens to the
            stack, and wrote each one down as a spec. I then turned those specs into code –
            co-created with AI, and filled the technical gaps a designer has next to a full-stack
            developer. Design and code still match.
          </p>
          <Outside href={GITHUB}>Code on GitHub</Outside>
        </div>
      </Section>

      <Section
        title="The stack"
        intro="Each and every decision matters: weighed for impact against effort."
      >
        <div className={cardBox}>
          <ul className="flex flex-col">
            {stack.map(([name, role], i) => (
              <li key={name}>
                {i > 0 && <Divider decorative />}
                <div className="grid grid-cols-1 gap-1 px-4 py-3 md:grid-cols-2 md:gap-4">
                  <span className="body-sm-semibold text-neutral-default">{name}</span>
                  <span className="body-sm-regular text-neutral-subtle">{role}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section
        title="Foundations"
        intro="The tokens the whole system is built on, drawn from the same exported data the CSS is generated from. Use the toolbar to switch between Light and Dark and between the Layout widths."
      >
        <div className="intro-cards gap-6 lg:gap-y-4">
          {foundations.map(([id, title, text]) => (
            <DocCard key={id} href={`./?path=/story/${id}`} title={title} text={text} />
          ))}
        </div>
      </Section>

      <Section
        title="Components"
        intro="Each page has the purpose, every property with a working control, all the states, and the accessibility and code notes from Figma."
      >
        <div className="intro-cards gap-6 lg:gap-y-4" data-component-cards={components.length}>
          {components.map(([id, title, text]) => (
            <DocCard
              key={id}
              href={`./?path=/docs/components-${id}--docs`}
              title={title}
              text={text}
            />
          ))}
        </div>
      </Section>

      <section className={highlightBox} aria-labelledby="talk">
        <h2 id="talk" className="heading-xl-semibold text-neutral-default">
          Questions or a project in mind?
        </h2>
        <p className="body-md-regular text-neutral-subtle">
          I’m happy to talk about design systems, handoff and product design.
        </p>
        <div className="flex flex-wrap gap-3">
          <LinkButton
            variant="highlight"
            href={PORTFOLIO}
            label="See portfolio"
            iconAfter={ExternalLink}
            external
          />
          <LinkButton variant="secondary" href={LINKEDIN} label="Get in touch" external />
        </div>
        <p className="body-sm-regular text-neutral-subtle">
          <Link href={`mailto:${EMAIL}`} className={inlineLink}>
            {EMAIL}
          </Link>
        </p>
      </section>
    </div>
  );
}
