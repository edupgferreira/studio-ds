import type { Meta, StoryObj } from '@storybook/react-vite';
import { MapPin } from 'lucide-react';
import { hideProps, iconBeforeControl, iconArg } from '../../utils/docsProps';
import { MenuItem } from '../MenuItem';
import { Select, type SelectProps } from './Select';

const sizes = ['sm', 'md', 'lg'] as const;

const countries = [
  ['pt', 'Portugal'],
  ['es', 'Spain'],
  ['fr', 'France'],
  ['it', 'Italy'],
  ['de', 'Germany'],
  ['nl', 'Netherlands'],
] as const;

// The stories pass loose props (the multi and single value types differ), so they go through here.
const S = (props: Record<string, unknown>) => <Select {...(props as unknown as SelectProps)} />;

const options = countries.map(([id, label]) => <MenuItem key={id} id={id} label={label} />);

const meta = {
  title: 'Components/Select',
  component: Select,
  tags: ['autodocs'],
  args: {
    size: 'md',
    validation: 'none',
    label: 'Country',
    placeholder: 'Select a country',
    description: 'Auxiliary text',
    optional: false,
    hideLabel: false,
    iconBefore: iconArg('none'),
    clearable: false,
    isLoading: false,
    isDisabled: false,
    isMulti: false,
    children: options,
  },
  argTypes: {
    ...hideProps('id', 'name', 'isRequired', 'aria-label'),
    size: { control: 'inline-radio', options: sizes },
    validation: { control: 'inline-radio', options: ['none', 'error'] },
    label: { control: 'text' },
    hideLabel: { control: 'boolean' },
    placeholder: { control: 'text' },
    description: { control: 'text' },
    optional: { control: 'boolean' },
    // Figma's iconBefore is a boolean with an icon swap. Here it is off, or a map pin.
    iconBefore: iconBeforeControl,
    clearable: { control: 'boolean' },
    isLoading: { control: 'boolean' },
    isDisabled: { control: 'boolean' },
    isMulti: { control: 'boolean' },
    value: { table: { disable: true } },
    defaultValue: { control: false },
    onChange: { control: false },
    children: { control: false },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Lets people choose from a list: one option, or several with `isMulti`. The options are `MenuItem`s, each with an `id`; the list is styled as a Menu. For text where suggestions only help, use `Autocomplete`.',
          '',
          '**Field.** Built like `Input`: `sm` is 32px (`radius-sm`), `md` 40px (`radius-md`), `lg` 48px (`radius-lg`), `space-3` sides and a `space-2` gap. `sm` and `md` text is `field/md-regular` (16px on phones, 14px from 768px up); `lg` is always 16px. `iconBefore` adds an icon, `clearable` a CloseButton once there is a choice. Keyboard focus shows the ring on the edge, and 2px outside in error. The chevron turns up while the list is open.',
          '',
          '**Single.** The field is a text box: typing filters the list, the arrow keys move through it, Enter picks, Esc closes then clears, and an empty result shows “No results”. This is React Aria’s `ComboBox`, so the role is `combobox`.',
          '',
          '**Multiple.** `isMulti` shows each choice as a neutral Tag, and the field grows as they wrap. The field is a single button (React Aria’s `Select` with several choices), so the Tags are display only: remove one by choosing it again in the list, or press Backspace to remove the last. It does not filter as you type.',
          '',
          '**Value.** Pass `value` and `onChange` (controlled) or `defaultValue`; they use the item `id` (`isMulti`: an array of ids).',
          '',
          '**States.** `validation="error"` shows a red border and a red message, with no alert icon, so the end of the field stays clear for the chevron and Tags. `isLoading` shows a Spinner before the chevron, sets `aria-busy`, and shows “Loading…” while the list is empty. `isDisabled` uses the disabled tokens.',
          '',
          '**Accessibility.** `aria-expanded`, `aria-controls` and `aria-activedescendant` come from React Aria; an error sets `aria-invalid` and the description is linked with `aria-describedby`. A multi-select’s trigger is a button that opens a listbox.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => <S {...args} />,
};

export const Sizes: Story = {
  render: (raw) => {
    const args = raw as SelectProps;
    return (
      <div className="flex flex-col gap-6">
        {sizes.map((size) => (
          <S
            {...args}
            key={size}
            size={size}
            label={`Size ${size}`}
            description={undefined}
            defaultValue={args.isMulti ? ['pt'] : 'pt'}
          />
        ))}
      </div>
    );
  },
};

export const States: Story = {
  render: (raw) => {
    const args = raw as SelectProps;
    return (
      <div className="flex flex-col gap-6">
        <S {...args} label="Default" description={undefined} />
        <S
          {...args}
          label="Filled"
          description={undefined}
          defaultValue={args.isMulti ? ['pt', 'fr'] : 'pt'}
        />
        <S {...args} label="Error" validation="error" description="Choose a country." />
        <S {...args} label="Loading" isLoading description={undefined} />
        <S {...args} label="Disabled" isDisabled description={undefined} />
        <S
          {...args}
          label="Disabled filled"
          isDisabled
          description={undefined}
          defaultValue={args.isMulti ? ['pt', 'fr'] : 'pt'}
        />
      </div>
    );
  },
};

export const Multiple: Story = {
  args: { isMulti: true, clearable: true },
  render: (raw) => {
    const args = raw as SelectProps;
    return (
      <div className="flex flex-col gap-6">
        <S {...args} isMulti label="Countries" placeholder="Select countries" />
        <S
          {...args}
          isMulti
          label="With choices"
          defaultValue={['pt', 'es', 'fr', 'it', 'de']}
          description={undefined}
        />
        <S
          {...args}
          isMulti
          size="lg"
          label="Large, in error"
          validation="error"
          defaultValue={['pt', 'es']}
          description="Choose at most four."
        />
      </div>
    );
  },
};

export const WithIcon: Story = {
  render: (raw) => {
    const args = raw as SelectProps;
    return (
      <S {...args} iconBefore={MapPin} clearable defaultValue={args.isMulti ? ['pt'] : 'pt'} />
    );
  },
};

export const HiddenLabel: Story = {
  args: { hideLabel: true, label: 'Country', description: undefined },
  render: (args) => <S {...args} />,
};

export const Empty: Story = {
  tags: ['!autodocs'],
  render: () => (
    <S label="Country" placeholder="Select a country">
      {[]}
    </S>
  ),
};

export const LoadingList: Story = {
  tags: ['!autodocs'],
  render: () => (
    <S label="Country" placeholder="Select a country" isLoading>
      {[]}
    </S>
  ),
};
