import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bell, Bookmark, Heart, Plus, Search, Settings } from 'lucide-react';
import { IconButton, type IconButtonPressProps } from './IconButton';
import { buttonNoise, hideProps } from '../../utils/docsProps';

const variants = ['primary', 'subtle', 'secondary', 'tertiary', 'danger', 'highlight'] as const;
const toggles = ['subtle', 'secondary', 'tertiary'] as const;
const sizes = ['sm', 'md', 'lg'] as const;

const meta = {
  title: 'Components/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  args: { icon: Heart, label: 'Like', variant: 'primary', size: 'md', shape: 'default' },
  argTypes: {
    ...hideProps(...buttonNoise),
    variant: { control: 'select', options: variants },
    size: { control: 'inline-radio', options: sizes },
    shape: { control: 'inline-radio', options: ['default', 'circle'] },
    label: { control: 'text' },
    // The icon is an instance swap in Figma. Here it is a pick from a few lucide-react icons.
    icon: {
      control: 'select',
      options: ['Heart', 'Bookmark', 'Bell', 'Plus', 'Search', 'Settings'],
      mapping: { Heart, Bookmark, Bell, Plus, Search, Settings },
    },
    isDisabled: { control: 'boolean' },
    isLoading: { control: 'boolean' },
    isSelected: { control: 'boolean' },
    defaultSelected: { control: false },
    onChange: { control: false },
    onPress: { action: 'pressed' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'An icon-only button.',
          '',
          '**Variants** are the Button’s: `primary`, `subtle`, `secondary`, `tertiary`, `danger` and `highlight`. `subtle` uses a `Background/Neutral/Subtle` fill, with the focus ring on its edge. Use `subtle` instead of `secondary`, not next to it.',
          '',
          '**Sizes and shape.** `sm` is 32px (desktop only), `md` is 40px with a 48px touch target, `lg` is 48px. `shape="circle"` makes it fully round.',
          '',
          '**Selected** toggles `subtle`, `secondary` and `tertiary` only, and sets `aria-pressed`. Pass `isSelected` and `onChange` (controlled) or `defaultSelected`; the other variants ignore them. A selected button takes the strong fill, so its focus ring sits 2px outside.',
          '',
          '**States.** Hover and pressed share one look; keyboard focus shows the focus ring. `isDisabled` uses the disabled tokens. `isLoading` keeps the size, hides the icon and shows a Spinner (`Icon/Highlight/Default` on unselected subtle, secondary and tertiary; the icon colour on strong fills and when selected). It sets `aria-busy` and ignores presses.',
          '',
          '**Accessibility.** `label` is required and becomes the `aria-label`, because the button has no text. The icon is decorative. Built on React Aria’s `Button` (or `ToggleButton` when selectable).',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// secondary can be selected, so every control, isSelected included, changes what is drawn.
export const Playground: Story = { args: { variant: 'secondary' } };

export const Variants: Story = {
  render: (raw) => {
    const args = raw as IconButtonPressProps;
    return (
      <div className="flex flex-wrap items-center gap-3">
        {variants.map((variant) => (
          <IconButton key={variant} {...args} variant={variant} label={variant} />
        ))}
      </div>
    );
  },
};

export const Sizes: Story = {
  render: (raw) => {
    const args = raw as IconButtonPressProps;
    return (
      <div className="flex flex-wrap items-center gap-3">
        {sizes.map((size) => (
          <IconButton key={size} {...args} size={size} label={size} />
        ))}
      </div>
    );
  },
};

export const Circle: Story = {
  render: (raw) => {
    const args = raw as IconButtonPressProps;
    return (
      <div className="flex flex-wrap items-center gap-3">
        {sizes.map((size) => (
          <IconButton key={size} {...args} size={size} shape="circle" label={`${size} circle`} />
        ))}
      </div>
    );
  },
};

// Only subtle, secondary and tertiary can be selected.
export const Selected: Story = {
  render: (raw) => {
    const args = raw as IconButtonPressProps;
    return (
      <div className="flex flex-wrap items-center gap-3">
        {toggles.map((variant) => (
          <IconButton
            key={variant}
            icon={Bookmark}
            size={args.size}
            shape={args.shape}
            variant={variant}
            label={`${variant} selected`}
            defaultSelected
          />
        ))}
        {toggles.map((variant) => (
          <IconButton
            key={`${variant}-off`}
            icon={Bookmark}
            size={args.size}
            shape={args.shape}
            variant={variant}
            label={`${variant} not selected`}
            defaultSelected={false}
          />
        ))}
      </div>
    );
  },
};

export const Loading: Story = {
  render: (raw) => {
    const args = raw as IconButtonPressProps;
    return (
      <div className="flex flex-wrap items-center gap-3">
        {variants.map((variant) => (
          <IconButton key={variant} {...args} variant={variant} label={variant} isLoading />
        ))}
        {toggles.map((variant) => (
          <IconButton
            key={`${variant}-sel`}
            icon={Bookmark}
            variant={variant}
            label={`${variant} selected`}
            defaultSelected
            isLoading
          />
        ))}
      </div>
    );
  },
};

export const Disabled: Story = {
  render: (raw) => {
    const args = raw as IconButtonPressProps;
    return (
      <div className="flex flex-wrap items-center gap-3">
        {variants.map((variant) => (
          <IconButton key={variant} {...args} variant={variant} label={variant} isDisabled />
        ))}
        {toggles.map((variant) => (
          <IconButton
            key={`${variant}-sel`}
            icon={Bookmark}
            variant={variant}
            label={`${variant} selected`}
            defaultSelected
            isDisabled
          />
        ))}
      </div>
    );
  },
};

// Every variant at every size, to compare with the Figma IconButton page side by side.
export const Matrix: Story = {
  render: (raw) => {
    const args = raw as IconButtonPressProps;
    return (
      <div className="flex flex-col gap-6">
        {sizes.map((size) => (
          <div key={size} className="flex flex-wrap items-center gap-3">
            {variants.map((variant) => (
              <IconButton
                key={variant}
                {...args}
                size={size}
                variant={variant}
                label={`${variant} ${size}`}
              />
            ))}
          </div>
        ))}
      </div>
    );
  },
};

// Counts presses and toggles, so the browser check can prove mouse, Enter and Space work.
export const PressCounter: Story = {
  tags: ['!autodocs'],
  render: (args) => {
    const [count, setCount] = useState(0);
    return (
      <div className="body-md-regular text-neutral-default flex items-center gap-3">
        <IconButton {...args} onPress={() => setCount((n) => n + 1)} />
        <output aria-label="Presses">{count}</output>
      </div>
    );
  },
};

export const ToggleCounter: Story = {
  tags: ['!autodocs'],
  args: { variant: 'secondary' },
  render: (args) => {
    const [count, setCount] = useState(0);
    return (
      <div className="body-md-regular text-neutral-default flex items-center gap-3">
        <IconButton
          icon={args.icon}
          label={args.label}
          size={args.size}
          shape={args.shape}
          isDisabled={args.isDisabled}
          isLoading={args.isLoading}
          variant="secondary"
          defaultSelected={false}
          onChange={() => setCount((n) => n + 1)}
        />
        <output aria-label="Changes">{count}</output>
      </div>
    );
  },
};
