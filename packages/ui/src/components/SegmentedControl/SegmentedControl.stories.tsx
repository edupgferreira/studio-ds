import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Moon, Monitor, Sun } from 'lucide-react';
import type { Key } from 'react-aria-components';
import { SegmentedControl, type SegmentedControlProps } from './SegmentedControl';
import { SegmentedControlItem } from './SegmentedControlItem';

const sizes = ['sm', 'md'] as const;

const meta = {
  title: 'Components/SegmentedControl',
  component: SegmentedControl,
  subcomponents: { SegmentedControlItem },
  tags: ['autodocs'],
  args: {
    size: 'md',
    isDisabled: false,
    'aria-label': 'View',
    defaultValue: 'list',
    children: 'three items' as never,
  },
  argTypes: {
    'aria-describedby': { table: { disable: true } },
    size: { control: 'inline-radio', options: sizes },
    isDisabled: { control: 'boolean' },
    value: { table: { disable: true } },
    defaultValue: {
      name: 'initial choice',
      control: 'select',
      options: ['list', 'grid', 'map'],
      description: 'Which item starts selected.',
    },
    onChange: { control: false },
    children: {
      name: 'items',
      control: 'select',
      options: ['two items', 'three items', 'four items'],
      description: 'How many items the control holds.',
    },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A row of two to five related options where exactly one is active, such as a view or a theme. The result shows straight away. Not for navigation: to switch pages, such as languages, use links.',
          '',
          '**Track.** `Background/Neutral/Subtlest` with `space-1` padding and no gap. `sm` is 32px tall with `radius-sm`; `md` is 40px with `radius-md`, the same heights as Button. The items take the control’s `size`.',
          '',
          '**Items.** `SegmentedControlItem` has a `label` and an optional `iconBefore`. `sm` is 24px with `radius-xs`, 12px semibold text and a 16px icon; `md` is 32px with `radius-sm`, 14px semibold text and a 20px icon. The corners nest inside the track. Unselected items are `Text/Neutral/Subtle` (`Text/Neutral/Default` on hover, with `Background/Neutral/Subtle Hover`). The selected one is `Surface/Overlay` with a 1px `Border/Neutral/Subtle` line and `shadow-xs`. The weight never changes, so selecting doesn’t shift the layout. `hideLabel` makes a square, icon-only item; its label stays as the `aria-label`.',
          '',
          '**State.** Pass `value` and `onChange` (controlled) or `defaultValue`; both use the item’s `id`. One item is always active. `isDisabled` on the control or on an item uses the disabled tokens. Focus shows the ring on the item’s edge.',
          '',
          '**Accessibility.** React Aria’s `ToggleButtonGroup` with `selectionMode="single"` and `disallowEmptySelection`, a `radiogroup` of `radio` buttons. The control needs an `aria-label`. Arrow keys move between items.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof SegmentedControl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: ({ children, ...args }) => {
    const [value, setValue] = useState<Key>(args.defaultValue ?? 'list');
    useEffect(() => setValue(args.defaultValue ?? 'list'), [args.defaultValue]);
    const all: [string, string][] = [
      ['list', 'List'],
      ['grid', 'Grid'],
      ['map', 'Map'],
      ['table', 'Table'],
    ];
    const count = children === 'two items' ? 2 : children === 'four items' ? 4 : 3;
    return (
      <SegmentedControl {...args} value={value} onChange={setValue}>
        {all.slice(0, count).map(([id, label]) => (
          <SegmentedControlItem key={id} id={id} label={label} />
        ))}
      </SegmentedControl>
    );
  },
};

export const Sizes: Story = {
  render: (raw) => {
    const args = raw as SegmentedControlProps;
    return (
      <div className="flex flex-col items-start gap-6">
        {sizes.map((size) => (
          <SegmentedControl key={size} {...args} size={size} aria-label={`Size ${size}`}>
            <SegmentedControlItem id="list" label="List" />
            <SegmentedControlItem id="grid" label="Grid" />
            <SegmentedControlItem id="map" label="Map" />
          </SegmentedControl>
        ))}
      </div>
    );
  },
};

export const WithIcons: Story = {
  render: (raw) => {
    const args = raw as SegmentedControlProps;
    return (
      <div className="flex flex-col items-start gap-6">
        {sizes.map((size) => (
          <SegmentedControl
            key={size}
            {...args}
            size={size}
            aria-label={`Icons ${size}`}
            defaultValue="light"
          >
            <SegmentedControlItem id="light" label="Light" iconBefore={Sun} />
            <SegmentedControlItem id="dark" label="Dark" iconBefore={Moon} />
            <SegmentedControlItem id="system" label="System" iconBefore={Monitor} />
          </SegmentedControl>
        ))}
      </div>
    );
  },
};

export const IconOnly: Story = {
  render: (raw) => {
    const args = raw as SegmentedControlProps;
    return (
      <div className="flex flex-col items-start gap-6">
        {sizes.map((size) => (
          <SegmentedControl
            key={size}
            {...args}
            size={size}
            aria-label={`Theme ${size}`}
            defaultValue="light"
          >
            <SegmentedControlItem id="light" label="Light" iconBefore={Sun} hideLabel />
            <SegmentedControlItem id="dark" label="Dark" iconBefore={Moon} hideLabel />
          </SegmentedControl>
        ))}
      </div>
    );
  },
};

export const Disabled: Story = {
  render: (raw) => {
    const args = raw as SegmentedControlProps;
    return (
      <div className="flex flex-col items-start gap-6">
        <SegmentedControl {...args} aria-label="All disabled" isDisabled>
          <SegmentedControlItem id="list" label="List" />
          <SegmentedControlItem id="grid" label="Grid" />
        </SegmentedControl>
        <SegmentedControl {...args} aria-label="One disabled">
          <SegmentedControlItem id="list" label="List" />
          <SegmentedControlItem id="grid" label="Grid" isDisabled />
          <SegmentedControlItem id="map" label="Map" />
        </SegmentedControl>
      </div>
    );
  },
};
