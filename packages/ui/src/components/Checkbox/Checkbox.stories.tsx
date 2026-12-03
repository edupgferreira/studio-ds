import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { hideProps } from '../../utils/docsProps';
import { Form } from 'react-aria-components';
import { Button } from '../Button';
import { Checkbox, type CheckboxProps } from './Checkbox';
import { CheckboxGroup } from './CheckboxGroup';

const sizes = ['sm', 'md'] as const;
const variants = ['default', 'highlight'] as const;

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  subcomponents: { CheckboxGroup },
  tags: ['autodocs'],
  args: {
    variant: 'default',
    size: 'md',
    validation: 'none',
    label: 'Label',
    hideLabel: false,
    description: 'Auxiliary text',
    isDisabled: false,
    isIndeterminate: false,
  },
  argTypes: {
    ...hideProps(
      'autoFocus',
      'onFocus',
      'onBlur',
      'id',
      'name',
      'value',
      'isRequired',
      'aria-label',
      'aria-describedby',
    ),
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    validation: { control: 'inline-radio', options: ['none', 'error'] },
    label: { control: 'text' },
    hideLabel: { control: 'boolean' },
    description: { control: 'text' },
    isSelected: { control: 'boolean' },
    defaultSelected: { control: false },
    isIndeterminate: { control: 'boolean' },
    isDisabled: { control: 'boolean' },
    onChange: { control: false },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A box that can be checked, unchecked or indeterminate, with a label and an optional description. Use `CheckboxGroup` for a set of them.',
          '',
          '**Look.** `md` is a 20px box with a 16px label (`body/md`); `sm` is a 16px box with a 14px label. The box has `radius-xs` and a 1px `Border/Neutral/Strong` line on `Background/Neutral/Base`. Checked and indeterminate fill it with `Background/Neutral/Strong` and an `Icon/Neutral/Inverse` mark. `variant="highlight"` fills it with `Background/Highlight/Default` and an `Icon/Neutral/On Solid` mark.',
          '',
          '**Validation.** `validation="error"` turns the border red, or the fill red when checked, and sets `aria-invalid`. In a group, set it on the `CheckboxGroup`.',
          '',
          '**States.** Hover, pressed and focus come from React Aria. The focus ring wraps the box, not the label: on its edge when empty, 2px outside when filled or in error. `isDisabled` uses the disabled tokens for the box, mark and text. The whole row is clickable.',
          '',
          '**Required and optional (decision 058).** `isRequired` adds `aria-required` and validates on submit through React Aria’s form validation, inside a React Aria `Form`; required groups aren’t marked, and `optional` adds “(optional)” after the label (never both: it warns in development). No error shows on load, on first focus or when someone tabs past it empty. After a failed submit it shows `validation="error"` with `errorMessage` in place of the description (“Choose at least one way to reach you”, never “This field is required”), focus moves to the first field with an error, and the error clears as soon as the value is valid. See the Required story and the Form story of Input.',
          '**Accessibility.** Built on React Aria’s `Checkbox`: Space toggles it, and the label and description are linked to it. With `hideLabel` the label stays as the `aria-label`. `isIndeterminate` is visual and sets `aria-checked="mixed"`; the next click checks it.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => {
    const { isSelected, ...rest } = args;
    const [checked, setChecked] = useState(Boolean(isSelected));
    return <Checkbox {...rest} isSelected={checked} onChange={setChecked} />;
  },
};

export const Variants: Story = {
  render: (raw) => {
    const args = raw as CheckboxProps;
    return (
      <div className="flex flex-col gap-6">
        {variants.map((variant) => (
          <div key={variant} className="flex flex-wrap gap-8">
            <Checkbox
              {...args}
              variant={variant}
              label={`${variant} off`}
              defaultSelected={false}
            />
            <Checkbox {...args} variant={variant} label={`${variant} on`} defaultSelected />
            <Checkbox {...args} variant={variant} label={`${variant} mixed`} isIndeterminate />
          </div>
        ))}
      </div>
    );
  },
};

export const Sizes: Story = {
  render: (raw) => {
    const args = raw as CheckboxProps;
    return (
      <div className="flex flex-wrap items-start gap-8">
        {sizes.map((size) => (
          <Checkbox key={size} {...args} size={size} label={`Size ${size}`} defaultSelected />
        ))}
      </div>
    );
  },
};

export const States: Story = {
  render: (raw) => {
    const args = raw as CheckboxProps;
    return (
      <div className="flex flex-col gap-6">
        {variants.map((variant) => (
          <div key={variant} className="flex flex-wrap gap-8">
            <Checkbox {...args} variant={variant} label="Off" description={undefined} />
            <Checkbox
              {...args}
              variant={variant}
              label="On"
              description={undefined}
              defaultSelected
            />
            <Checkbox
              {...args}
              variant={variant}
              label="Error off"
              description={undefined}
              validation="error"
            />
            <Checkbox
              {...args}
              variant={variant}
              label="Error on"
              description={undefined}
              validation="error"
              defaultSelected
            />
            <Checkbox
              {...args}
              variant={variant}
              label="Disabled off"
              description={undefined}
              isDisabled
            />
            <Checkbox
              {...args}
              variant={variant}
              label="Disabled on"
              description={undefined}
              isDisabled
              defaultSelected
            />
            <Checkbox
              {...args}
              variant={variant}
              label="Disabled mixed"
              description={undefined}
              isDisabled
              isIndeterminate
            />
          </div>
        ))}
      </div>
    );
  },
};

export const HiddenLabel: Story = {
  args: { hideLabel: true, label: 'Accept the terms', description: undefined },
};

export const Group: Story = {
  tags: ['!autodocs'],
  render: () => (
    <CheckboxGroup
      label="Notifications"
      description="Choose how we reach you."
      defaultValue={['email']}
    >
      <Checkbox value="email" label="Email" />
      <Checkbox value="sms" label="Text message" description="Standard rates apply" />
      <Checkbox value="push" label="Push" />
    </CheckboxGroup>
  ),
};

export const GroupHorizontal: Story = {
  tags: ['!autodocs'],
  render: () => (
    <CheckboxGroup label="Toppings" orientation="horizontal" optional>
      <Checkbox value="a" label="Olives" />
      <Checkbox value="b" label="Basil" />
      <Checkbox value="c" label="Capers" />
    </CheckboxGroup>
  ),
};

export const GroupError: Story = {
  tags: ['!autodocs'],
  render: () => (
    <CheckboxGroup label="Agreements" validation="error" description="Choose at least one.">
      <Checkbox value="a" label="Terms" />
      <Checkbox value="b" label="Privacy" />
    </CheckboxGroup>
  ),
};

export const GroupSizes: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="flex flex-wrap gap-12">
      {sizes.map((size) => (
        <CheckboxGroup
          key={size}
          size={size}
          variant="highlight"
          label={`Size ${size}`}
          defaultValue={['b']}
        >
          <Checkbox value="a" label="One" description="Auxiliary text" />
          <Checkbox value="b" label="Two" />
          <Checkbox value="c" label="Three" />
        </CheckboxGroup>
      ))}
    </div>
  ),
};

// Required (decision 058): submit with none chosen and the group shows its message. Nothing is marked.
export const GroupRequired: Story = {
  tags: ['!autodocs'],
  render: () => (
    <Form
      validationBehavior="native"
      onSubmit={(e) => e.preventDefault()}
      className="flex max-w-sm flex-col gap-6"
    >
      <CheckboxGroup
        label="Notifications"
        name="notifications"
        isRequired
        errorMessage="Choose at least one way to reach you"
      >
        <Checkbox value="email" label="Email" />
        <Checkbox value="sms" label="Text message" />
      </CheckboxGroup>
      <Button type="submit" label="Send" />
    </Form>
  ),
};
