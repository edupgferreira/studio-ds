import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CloseButton } from './CloseButton';
import { accessibilityLabel, buttonNoise, hideProps } from '../../utils/docsProps';

const meta = {
  title: 'Components/CloseButton',
  component: CloseButton,
  tags: ['autodocs'],
  args: { label: 'Close', size: 'md' },
  argTypes: {
    ...hideProps(...buttonNoise, 'type'),
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    label: accessibilityLabel(),
    isDisabled: { control: 'boolean' },
    onPress: { action: 'pressed' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A round ✕ button that clears a field or closes a surface.',
          '',
          '**Sizes.** `sm` is 24px with a 16px icon: it clears a value in Input and Select (`clearable`). `md` is 32px with a 20px icon: it closes a Dialog or BottomSheet. 24px meets the WCAG 2.5.8 minimum target size.',
          '',
          '**States.** No fill at rest, fully round. Hover adds a `Background/Neutral/Subtle Hover` circle, which shows on fields and on Dialog and BottomSheet surfaces in both modes. The ✕ is `Icon/Neutral/Subtle`, `Icon/Neutral/Hover` on hover and `Icon/Neutral/Disabled` when disabled. Keyboard focus shows the focus ring on its edge.',
          '',
          '**Accessibility.** `label` is required and names the action: “Clear” in fields, “Close” in a Dialog or BottomSheet. After clearing, focus goes back to the field. Built on React Aria’s `Button` with `type="button"`.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof CloseButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      <CloseButton {...args} size="sm" label="Clear" />
      <CloseButton {...args} size="md" label="Close" />
    </div>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <div className="flex items-center gap-3">
      <CloseButton {...args} size="sm" label="Clear" isDisabled />
      <CloseButton {...args} size="md" label="Close" isDisabled />
    </div>
  ),
};

// Shown on the surfaces it is used on, so the hover circle can be checked in both modes.
export const OnSurfaces: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-4">
      <div className="bg-overlay border-neutral-subtle rounded-lg border p-4">
        <CloseButton {...args} size="md" label="Close" />
      </div>
      <div className="bg-base border-neutral-default flex items-center gap-2 rounded-md border px-3 py-2">
        <span className="field-md-regular text-neutral-default">Search text</span>
        <CloseButton {...args} size="sm" label="Clear" />
      </div>
    </div>
  ),
};

export const PressCounter: Story = {
  tags: ['!autodocs'],
  render: (args) => {
    const [count, setCount] = useState(0);
    return (
      <div className="body-md-regular text-neutral-default flex items-center gap-3">
        <CloseButton {...args} onPress={() => setCount((n) => n + 1)} />
        <output aria-label="Presses">{count}</output>
      </div>
    );
  },
};
