import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronDown, Plus } from 'lucide-react';
import { Button } from './Button';
import { buttonIconControl, buttonNoise, hideProps, iconArg } from '../../utils/docsProps';

const variants = ['primary', 'subtle', 'secondary', 'tertiary', 'danger', 'highlight'] as const;
const sizes = ['sm', 'md', 'lg'] as const;

const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  args: {
    label: 'Label',
    variant: 'primary',
    size: 'md',
    iconBefore: iconArg('none'),
    iconAfter: iconArg('none'),
  },
  argTypes: {
    ...hideProps(...buttonNoise),
    variant: { control: 'select', options: variants },
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    // Figma has these as on/off switches. In code they take an icon component, so the control
    // picks a lucide-react icon (none by default).
    iconBefore: buttonIconControl,
    iconAfter: buttonIconControl,
    isDisabled: { control: 'boolean' },
    isLoading: { control: 'boolean' },
    onPress: { action: 'pressed' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Triggers an action.',
          '',
          '**Emphasis** runs `primary` (strong fill), `subtle` (`Background/Neutral/Subtle`, for toolbars, cards and dense layouts), `secondary` (outline) and `tertiary` (transparent). `danger` and `highlight` are roles, not levels. Use `subtle` instead of `secondary`, not next to it, in the same group.',
          '',
          '**Sizes.** `sm` is 32px (desktop only), `md` is 40px with a 48px touch target, `lg` is 48px.',
          '',
          '**States.** Hover and pressed share one look. Keyboard focus shows the focus ring: on the edge for `subtle`, `secondary` and `tertiary`, 2px outside for the strong fills. `isDisabled` uses the disabled tokens. `isLoading` keeps the width, hides the content and shows a Spinner; it sets `aria-busy`, and presses are ignored while the button stays focusable. The Spinner uses `Icon/Highlight/Default` on `subtle`, `secondary` and `tertiary`, and the label colour on the strong fills.',
          '',
          '**Code.** Built on React Aria’s `Button`. `iconBefore` and `iconAfter` take an icon component (a lucide-react icon or `Pix`); they are decorative (`aria-hidden`). Use `onPress`, not `onClick`.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant} label={variant} />
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {sizes.map((size) => (
        <Button key={size} {...args} size={size} label={size} />
      ))}
    </div>
  ),
};

export const WithIcons: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      <Button {...args} iconBefore={Plus} label="Add" />
      <Button {...args} iconAfter={ChevronDown} label="Options" />
      <Button {...args} iconBefore={Plus} iconAfter={ChevronDown} label="Both" />
      <Button {...args} size="sm" iconBefore={Plus} label="Small" />
      <Button {...args} size="lg" iconBefore={Plus} label="Large" />
    </div>
  ),
};

export const Loading: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant} label={variant} isLoading />
      ))}
    </div>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {variants.map((variant) => (
        <Button key={variant} {...args} variant={variant} label={variant} isDisabled />
      ))}
    </div>
  ),
};

// Every variant at every size, to compare with the Figma Button page side by side.
export const Matrix: Story = {
  parameters: { layout: 'padded' },
  render: (args) => (
    <div className="flex flex-col gap-6">
      {sizes.map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-3">
          {variants.map((variant) => (
            <Button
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
  ),
};

// Counts presses, so the browser check can prove that mouse, touch, Enter and Space all fire onPress
// and that a loading or disabled button ignores them.
export const PressCounter: Story = {
  tags: ['!autodocs'],
  render: (args) => {
    const [count, setCount] = useState(0);
    return (
      <div className="flex items-center gap-3 body-md-regular text-neutral-default">
        <Button {...args} onPress={() => setCount((n) => n + 1)} />
        <output aria-label="Presses">{count}</output>
      </div>
    );
  },
};
