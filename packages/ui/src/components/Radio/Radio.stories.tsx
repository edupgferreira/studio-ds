import type { Meta, StoryObj } from '@storybook/react-vite';
import { hideProps } from '../../utils/docsProps';
import { Radio } from './Radio';
import { RadioGroup, type RadioGroupProps } from './RadioGroup';

const sizes = ['sm', 'md'] as const;
const variants = ['default', 'highlight'] as const;

const items = (disabled?: boolean) => [
  <Radio key="a" value="a" label="One" description="Auxiliary text" />,
  <Radio key="b" value="b" label="Two" />,
  <Radio key="c" value="c" label="Three" isDisabled={disabled} />,
];

const allItems = [
  ...items(),
  <Radio key="d" value="d" label="Four" />,
  <Radio key="e" value="e" label="Five" />,
];

// Radio is only meaningful inside a RadioGroup, so the stories document the group and its items.
const meta = {
  title: 'Components/Radio',
  component: RadioGroup,
  subcomponents: { Radio },
  tags: ['autodocs'],
  args: {
    variant: 'default',
    size: 'md',
    validation: 'none',
    orientation: 'vertical',
    label: 'Label',
    description: 'Auxiliary text',
    optional: false,
    isDisabled: false,
    defaultValue: 'b',
    children: 'three options' as never,
  },
  argTypes: {
    ...hideProps(
      'id',
      'name',
      'value',
      'isRequired',
      'isReadOnly',
      'aria-label',
      'aria-describedby',
    ),
    variant: { control: 'inline-radio', options: variants },
    size: { control: 'inline-radio', options: sizes },
    validation: { control: 'inline-radio', options: ['none', 'error'] },
    orientation: { control: 'inline-radio', options: ['vertical', 'horizontal'] },
    label: { control: 'text' },
    description: { control: 'text' },
    optional: { control: 'boolean' },
    isDisabled: { control: 'boolean' },
    defaultValue: {
      name: 'initial choice',
      control: 'select',
      options: ['none', 'a', 'b', 'c'],
      mapping: { none: undefined, a: 'a', b: 'b', c: 'c' },
      description: 'Which option starts selected. Radios the group does not have are ignored.',
    },
    onChange: { control: false },
    children: {
      name: 'options',
      control: 'select',
      options: ['two options', 'three options', 'five options'],
      mapping: {
        'two options': allItems.slice(0, 2),
        'three options': allItems.slice(0, 3),
        'five options': allItems,
      },
      description: 'How many Radios the group holds.',
    },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A set of choices of which exactly one is picked. `RadioGroup` holds the label, the description and the size, variant and validation of its `Radio`s.',
          '',
          '**Look.** `md` is a 20px circle with a 16px label (`body/md`); `sm` is a 16px circle with a 14px label. The circle has `radius-full` and a 1px `Border/Neutral/Strong` line on `Background/Neutral/Base`. The chosen one is filled with `Background/Neutral/Strong` and an 8px `Icon/Neutral/Inverse` dot; `variant="highlight"` uses `Background/Highlight/Default` and an `Icon/Neutral/On Solid` dot.',
          '',
          '**Group.** The label is 14/20 semibold, with “(optional)” if `optional`. Items are 12px apart when stacked (8px for `sm`) and 24px apart side by side (16px for `sm`). The description is 12/16, in red with `validation="error"`.',
          '',
          '**States.** Hover, pressed and focus come from React Aria. The focus ring wraps the circle, on its edge when empty, 2px outside when chosen or in error. `isDisabled` works on the group or on one `Radio`. The whole row is clickable.',
          '',
          '**Required and optional (decision 058).** `isRequired` adds `aria-required` and validates on submit through React Aria’s form validation, inside a React Aria `Form`; required groups aren’t marked, and `optional` adds “(optional)” after the label (never both: it warns in development). No error shows on load, on first focus or when someone tabs past it empty. After a failed submit it shows `validation="error"` with `errorMessage` in place of the description (“Choose how we should reply”, never “This field is required”), focus moves to the first field with an error, and the error clears as soon as the value is valid. See the Required story and the Form story of Input.',
          '**Accessibility.** React Aria’s `RadioGroup`: one Tab stop, arrow keys move and choose, and the label and description are linked to the group. With `hideLabel` on a `Radio` the label stays as its `aria-label`.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => <RadioGroup {...args} key={String(args.defaultValue)} />,
};

export const Variants: Story = {
  render: (raw) => {
    const args = raw as RadioGroupProps;
    return (
      <div className="flex flex-wrap gap-12">
        {variants.map((variant) => (
          <RadioGroup
            {...args}
            key={variant}
            variant={variant}
            label={variant}
            description={undefined}
          >
            {items()}
          </RadioGroup>
        ))}
      </div>
    );
  },
};

export const Sizes: Story = {
  render: (raw) => {
    const args = raw as RadioGroupProps;
    return (
      <div className="flex flex-wrap gap-12">
        {sizes.map((size) => (
          <RadioGroup {...args} key={size} size={size} label={`Size ${size}`}>
            {items()}
          </RadioGroup>
        ))}
      </div>
    );
  },
};

export const States: Story = {
  render: (raw) => {
    const args = raw as RadioGroupProps;
    return (
      <div className="flex flex-wrap gap-12">
        <RadioGroup {...args} label="Error" validation="error" description="Choose one.">
          {items()}
        </RadioGroup>
        <RadioGroup
          {...args}
          label="Error, none chosen"
          validation="error"
          defaultValue={undefined}
          description={undefined}
        >
          {items()}
        </RadioGroup>
        <RadioGroup {...args} label="Disabled" isDisabled description={undefined}>
          {items()}
        </RadioGroup>
        <RadioGroup {...args} label="One disabled" description={undefined}>
          {items(true)}
        </RadioGroup>
      </div>
    );
  },
};

export const Horizontal: Story = {
  args: { orientation: 'horizontal', optional: true },
  render: (args) => <RadioGroup {...args}>{items()}</RadioGroup>,
};
