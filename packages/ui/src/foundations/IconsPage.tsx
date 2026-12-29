import { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { Instagram } from '../icons/Instagram';
import { Linkedin } from '../icons/Linkedin';
import { Pix } from '../icons/Pix';
import { icons } from './data';
import { lucideIcons } from './icons.generated';
import { Code, Page, Section } from './ui';

// Real classes, written out so each is found and built.
const SIZE_CLASSES = [
  { px: 16, name: 'xs', cls: 'size-4' },
  { px: 20, name: 'sm', cls: 'size-5' },
  { px: 24, name: 'md', cls: 'size-6' },
  { px: 32, name: 'lg', cls: 'size-8' },
  { px: 48, name: '2xl', cls: 'size-12' },
] as const;
const COLOURS = [
  { cls: 'icon-neutral-default', label: 'neutral-default' },
  { cls: 'icon-neutral-subtle', label: 'neutral-subtle' },
  { cls: 'icon-highlight-default', label: 'highlight-default' },
  { cls: 'icon-info-default', label: 'info-default' },
  { cls: 'icon-success-default', label: 'success-default' },
  { cls: 'icon-warning-default', label: 'warning-default' },
  { cls: 'icon-danger-default', label: 'danger-default' },
] as const;

function Sizes() {
  return (
    <Section
      title="Sizes"
      subtitle="Icons are drawn at 24px with a 2px stroke and scale in proportion, so the stroke is 1.33px at 16 and 4px at 48. Use xs, sm and md in interfaces; lg and 2xl for empty states and large touch areas."
    >
      <ul className="flex flex-wrap items-end gap-8">
        {SIZE_CLASSES.map((s) => (
          <li key={s.name} className="flex flex-col items-center gap-2">
            <CircleCheck size={s.px} className="icon-neutral-default" aria-hidden="true" />
            <span className="body-xs-semibold">{s.name}</span>
            <Code>{`size={${s.px}}`}</Code>
            <span className="detail-xs-light text-neutral-subtle">{s.cls}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Colours() {
  return (
    <Section
      title="Colour"
      subtitle="Colour an icon with the Icon tokens only. Inside a control, use the control's text colour."
    >
      <ul className="flex flex-wrap gap-6">
        {COLOURS.map((c) => (
          <li key={c.cls} className="flex flex-col items-center gap-2">
            <CircleCheck size={24} className={c.cls} aria-hidden="true" />
            <Code>{c.cls}</Code>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// The custom icons in the export, with the component that draws each.
const CUSTOM = [
  { name: 'pix', component: 'Pix', Icon: Pix },
  { name: 'linkedin', component: 'Linkedin', Icon: Linkedin },
  { name: 'instagram', component: 'Instagram', Icon: Instagram },
];

function Library() {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = lucideIcons.filter((i) => i.name.includes(q));
  const custom = CUSTOM.filter((i) => i.name.includes(q));
  return (
    <Section
      title="Library"
      subtitle={`${icons.lucide.length} Lucide icons and ${icons.custom.length} custom ones. In code, import the icon by name from lucide-react (<CircleCheck />) and keep the default stroke width. Decorative icons get aria-hidden; icon-only buttons need an aria-label.`}
    >
      <label className="flex max-w-xs flex-col gap-1">
        <span className="body-sm-semibold">Find an icon</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name"
          className="field-md-regular bg-neutral-base border-neutral-strong text-neutral-default h-10 rounded-md border-1 px-3 focus-visible:focus-ring-edge"
        />
      </label>
      <p className="body-sm-regular text-neutral-subtle" aria-live="polite">
        {shown.length + custom.length} of {icons.lucide.length + icons.custom.length} icons
      </p>
      <ul className="doc-cards">
        {shown.map(({ name, component: Icon }) => (
          <li
            key={name}
            className="border-neutral-subtle flex items-center gap-3 rounded-md border-1 p-3"
          >
            <Icon size={24} className="icon-neutral-default shrink-0" aria-hidden="true" />
            <Code>{name}</Code>
          </li>
        ))}
        {custom.map(({ name, component, Icon }) => (
          <li
            key={name}
            className="border-neutral-subtle flex items-center gap-3 rounded-md border-1 p-3"
          >
            <Icon size={24} className="icon-neutral-default shrink-0" />
            <span className="flex flex-col">
              <Code>{name}</Code>
              <span className="detail-xs-light text-neutral-subtle">
                custom, {component} from @studio/ui
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function IconsPage() {
  return (
    <Page
      group="Icons"
      title="Library"
      intro="Lucide, with three custom icons, Pix, LinkedIn and Instagram. The same names are in the Figma icon library."
    >
      <Sizes />
      <Colours />
      <Library />
    </Page>
  );
}
