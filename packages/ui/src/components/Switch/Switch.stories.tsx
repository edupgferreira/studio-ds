import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { hideProps } from '../../utils/docsProps';
import { Switch, type SwitchProps } from './Switch';

const sizes = ['sm', 'md'] as const;
const variants = ['default', 'highlight'] as const;

const meta = {
  title: 'Components/Switch',
  component: Switch,
  tags: ['autodocs'],
  args: {
    variant: 'default',
    size: 'md',
    label: 'Label',
    hideLabel: false,
    description: 'Auxiliary text',
    isDisabled: false,
  },
  argTypes: {
    ...hideProps(
      'autoFocus',
      'onFocus',
      'onBlur',
      'id',
      'name',
      'value',
      'isReadOnly',
      'aria-label',
      'aria-describedby',
    ),
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    label: { control: 'text' },
    hideLabel: { control: 'boolean' },
    description: { control: 'text' },
    isSelected: { control: 'boolean' },
    defaultSelected: { control: false },
    isDisabled: { control: 'boolean' },
    onChange: { control: false },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Turns a single setting on or off, taking effect straight away. For a choice that is submitted later, use a `Checkbox`.',
          '',
          '**Look.** `md` is a 36 × 20px track with a 16px knob and a 16px label; `sm` is a 28 × 16px track with a 12px knob and a 14px label, for dense desktop layouts. The track is `radius-full`. Off is a 1px `Border/Neutral/Strong` line on `Background/Neutral/Base` with an `Icon/Neutral/Subtle` knob. On is `Background/Neutral/Strong` with an `Icon/Neutral/Inverse` knob; `variant="highlight"` uses `Background/Highlight/Default` with an `Icon/Neutral/On Solid` knob. The knob slides at `duration-fast` (only when motion is allowed).',
          '',
          '**States.** Hover, pressed and focus come from React Aria. The focus ring wraps the track, on its edge when off, 2px outside when on. `isDisabled` uses the disabled tokens. There is no error state: an instant setting can’t be invalid. The whole row is clickable.',
          '',
          '**Accessibility.** React Aria’s `Switch`, a native checkbox with `role="switch"`. Space toggles it. With `hideLabel` the label stays as the `aria-label`.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    const { isSelected, ...rest } = args;
    const [on, setOn] = useState(Boolean(isSelected));
    return <Switch {...rest} isSelected={on} onChange={setOn} />;
  },
};

export const Variants: Story = {
  render: (raw) => {
    const args = raw as SwitchProps;
    return (
      <div className="flex flex-col gap-6">
        {variants.map((variant) => (
          <div key={variant} className="flex flex-wrap gap-8">
            <Switch {...args} variant={variant} label={`${variant} off`} description={undefined} />
            <Switch
              {...args}
              variant={variant}
              label={`${variant} on`}
              description={undefined}
              defaultSelected
            />
          </div>
        ))}
      </div>
    );
  },
};

export const Sizes: Story = {
  render: (raw) => {
    const args = raw as SwitchProps;
    return (
      <div className="flex flex-wrap items-start gap-8">
        {sizes.map((size) => (
          <Switch key={size} {...args} size={size} label={`Size ${size}`} defaultSelected />
        ))}
      </div>
    );
  },
};

export const States: Story = {
  render: (raw) => {
    const args = raw as SwitchProps;
    return (
      <div className="flex flex-col gap-6">
        {variants.map((variant) => (
          <div key={variant} className="flex flex-wrap gap-8">
            <Switch {...args} variant={variant} label="Off" description={undefined} />
            <Switch
              {...args}
              variant={variant}
              label="On"
              description={undefined}
              defaultSelected
            />
            <Switch
              {...args}
              variant={variant}
              label="Disabled off"
              description={undefined}
              isDisabled
            />
            <Switch
              {...args}
              variant={variant}
              label="Disabled on"
              description={undefined}
              isDisabled
              defaultSelected
            />
          </div>
        ))}
      </div>
    );
  },
};

export const HiddenLabel: Story = {
  args: { hideLabel: true, label: 'Dark mode', description: undefined },
};
