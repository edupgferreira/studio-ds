import { useState, type ComponentType } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Star } from 'lucide-react';
import { hrefControl, iconArg, tagIconControl } from '../../utils/docsProps';
import { Tag, TagGroup, type TagProps } from './Tag';

const variants = [
  'default',
  'neutral',
  'new',
  'highlight',
  'highlight-subtle',
  'warning',
  'danger',
  'success',
  'beta',
] as const;

// `removable` is a Figma property. In code it comes from the group: with `onRemove` set, every Tag
// shows the ✕. The stories turn the property into that.
type Args = TagProps & { removable: boolean };

const noop = () => {};

const meta: Meta<Args> = {
  title: 'Components/Tag',
  component: Tag as ComponentType<Args>,
  tags: ['autodocs'],
  args: {
    id: 'tag',
    label: 'Label',
    variant: 'default',
    removable: true,
    iconBefore: iconArg('none'),
    href: 'none' as never,
  },
  argTypes: {
    variant: { control: 'select', options: variants },
    label: { control: 'text' },
    removable: {
      control: 'boolean',
      description:
        'Shows the ✕. In code this is the TagGroup’s `onRemove`: set it and every Tag in the group can be removed.',
    },
    // Figma has this as an on/off switch plus an icon swap. In code it takes an icon component.
    iconBefore: tagIconControl,
    href: {
      ...hrefControl(true),
      description: 'Makes the Tag a link. It then reacts to hover.',
    },
    id: { table: { disable: true } },
    target: { table: { disable: true } },
    rel: { table: { disable: true } },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A compact label for a value, category or status. In a Select with `isMulti`, each selected item is a neutral Tag that is always removable (the ✕ removes that option).',
          '',
          '**Look.** 24px tall (`size-md`), `radius-xs`, 8px side padding (`space-2`), a 12px semibold label (`body/xs/xs-semibold`) and 16px icons. `default` is outlined; the other eight variants are filled: `neutral`, `new`, `highlight`, `highlight-subtle`, `warning`, `danger`, `success` and `beta`. `iconBefore` adds an icon before the label.',
          '',
          '**Removable.** With `onRemove` on the `TagGroup`, every Tag shows a 16px ✕ after the label, and Backspace or Delete removes the focused one. The ✕ is a button named “Remove” plus the Tag’s label.',
          '',
          '**States.** Hover and keyboard focus show the Hover fill, but only when the Tag does something: it can be removed, or it is a link (`href`). Keyboard focus shows the focus ring: on the edge for the outlined `default`, 2px outside for the filled variants.',
          '',
          '**Accessibility.** Tags always sit in a `TagGroup`, which is React Aria’s `TagGroup` (`role="grid"`). It needs an `aria-label`. Arrow keys move between the Tags.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  render: ({ removable, label, ...args }) => (
    <TagGroup aria-label="Tags" onRemove={removable ? noop : undefined}>
      <Tag {...args} id="one" label={label} />
      <Tag {...args} id="two" label="Second" />
      <Tag {...args} id="three" label="Third" />
    </TagGroup>
  ),
};

export const Variants: Story = {
  render: ({ removable, iconBefore }) => (
    <div className="flex flex-col gap-4">
      <TagGroup aria-label="Variants" onRemove={removable ? noop : undefined}>
        {variants.map((variant) => (
          <Tag
            key={variant}
            id={variant}
            variant={variant}
            label={variant}
            iconBefore={iconBefore}
          />
        ))}
      </TagGroup>
    </div>
  ),
};

export const WithIcons: Story = {
  args: { iconBefore: Star },
  render: ({ removable, iconBefore }) => (
    <TagGroup aria-label="With icons" onRemove={removable ? noop : undefined}>
      {variants.map((variant) => (
        <Tag key={variant} id={variant} variant={variant} label={variant} iconBefore={iconBefore} />
      ))}
    </TagGroup>
  ),
};

export const NotRemovable: Story = {
  args: { removable: false },
  render: ({ removable }) => (
    <TagGroup aria-label="Not removable" onRemove={removable ? noop : undefined}>
      {variants.map((variant) => (
        <Tag key={variant} id={variant} variant={variant} label={variant} />
      ))}
    </TagGroup>
  ),
};

export const Links: Story = {
  render: () => (
    <TagGroup aria-label="Topics">
      <Tag id="design" variant="default" label="Design" href="#design" />
      <Tag id="code" variant="neutral" label="Code" href="#code" />
      <Tag id="new" variant="new" label="New" href="#new" />
      <Tag id="beta" variant="beta" label="Beta" href="#beta" />
    </TagGroup>
  ),
};

// Removing really removes, so the browser check can prove the ✕, Backspace and Delete work.
export const Removing: Story = {
  tags: ['!autodocs'],
  render: () => {
    const all = ['React', 'Aria', 'Tailwind', 'Figma'];
    const [items, setItems] = useState(all);
    return (
      <div className="flex flex-col gap-4">
        <TagGroup
          aria-label="Stack"
          onRemove={(keys) => setItems((current) => current.filter((item) => !keys.has(item)))}
        >
          {items.map((item) => (
            <Tag key={item} id={item} variant="neutral" label={item} />
          ))}
        </TagGroup>
        <p className="body-md-regular text-neutral-default">
          Left: <output aria-label="Left">{items.join(', ') || 'none'}</output>
        </p>
      </div>
    );
  },
};
