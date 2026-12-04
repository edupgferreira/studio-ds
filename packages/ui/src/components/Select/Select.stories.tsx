import type { Meta, StoryObj } from '@storybook/react-vite';
import { MapPin } from 'lucide-react';
import { Form } from 'react-aria-components';
import { Button } from '../Button';
import { hideProps, iconArg, selectIconControl } from '../../utils/docsProps';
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
const manyOptions = Array.from({ length: 20 }, (_, i) => (
  <MenuItem key={i} id={`c${i}`} label={`Country ${i + 1}`} />
));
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
    errorMessage: 'Select a country',
    defaultValue: 'none' as never,
    children: 'six countries' as never,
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
    isRequired: { control: 'boolean' },
    errorMessage: { control: 'text', if: { arg: 'validation', eq: 'error' } },
    // Figma's iconBefore is a boolean with an icon swap. Here it picks one of a few icons, or none.
    iconBefore: selectIconControl,
    clearable: { control: 'boolean' },
    isLoading: { control: 'boolean' },
    isDisabled: { control: 'boolean' },
    isMulti: { control: 'boolean' },
    value: { table: { disable: true } },
    defaultValue: {
      name: 'initial choice',
      control: 'select',
      options: ['none', 'pt', 'es', 'fr'],
      mapping: { none: undefined, pt: 'pt', es: 'es', fr: 'fr' },
      description: 'Which option starts selected (a country code).',
    },
    onChange: { control: false },
    children: {
      name: 'options',
      control: 'select',
      options: ['three countries', 'six countries', 'many (20)', 'empty'],
      mapping: {
        'three countries': options.slice(0, 3),
        'six countries': options,
        'many (20)': [...options, ...manyOptions],
        empty: [],
      },
      description: 'Ready-made options for the list.',
    },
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
          '**Multiple.** `isMulti` shows each choice as a neutral Tag, and the field grows as they wrap. Every Tag in a Select is removable: it shows its ✕, and pressing it removes that option (a TagGroup, so Tab moves from the field to the Tags, the arrow keys move between them, and Delete or Backspace removes the focused one). In the list each option has a leading Checkbox (`selection=checkbox` on the MenuItem) that shows whether it is chosen, with no selected fill and a regular label; the Checkbox is decorative, because `aria-selected` on the option carries the state. The list stays open while people pick. Backspace on the field removes the last Tag, and removing the last one returns focus to the field. A click on the empty space beside the Tags opens the list. It does not filter as you type.',
          '',
          '**Value.** Pass `value` and `onChange` (controlled) or `defaultValue`; they use the item `id` (`isMulti`: an array of ids).',
          '',
          '**States.** `validation="error"` shows a red border and a red message, with no alert icon, so the end of the field stays clear for the chevron and Tags. `isLoading` shows a Spinner before the chevron, sets `aria-busy`, and shows “Loading…” while the list is empty. `isDisabled` uses the disabled tokens.',
          '',
          '**Required and optional (decision 058).** `isRequired` adds `aria-required` and validates on submit through React Aria’s form validation, inside a React Aria `Form`; required fields aren’t marked, and `optional` adds “(optional)” after the label (never both: it warns in development). No error shows on load, on first focus or when someone tabs past it empty. After a failed submit it shows `validation="error"` with `errorMessage` in place of the description (“Select a project type”, never “This field is required”), focus moves to the first field with an error, and the error clears as soon as the value is valid. See the Required story and the Form story of Input.',
          '**Accessibility.** `aria-expanded`, `aria-controls` and `aria-activedescendant` come from React Aria; an error sets `aria-invalid` and the description is linked with `aria-describedby`. A multi-select’s trigger is a button that opens a listbox.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => <S {...args} key={String(args.defaultValue)} />,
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

export const MultipleOpened: Story = {
  name: 'Multiple, opened',
  args: { isMulti: true },
  render: (raw) => {
    const args = raw as SelectProps;
    return (
      <div className="min-h-80">
        <S
          {...args}
          isMulti
          label="Countries"
          defaultValue={['pt', 'fr']}
          description={undefined}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector<HTMLButtonElement>(
      'button[aria-haspopup="listbox"]',
    );
    trigger?.click();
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

// Required (decision 058): submit empty and both fields show their message. Nothing is marked.
export const Required: Story = {
  tags: ['!autodocs'],
  render: () => (
    <Form
      validationBehavior="native"
      onSubmit={(e) => e.preventDefault()}
      className="flex max-w-sm flex-col gap-6"
    >
      <S
        label="Country"
        name="country"
        placeholder="Select a country"
        isRequired
        errorMessage="Select a country"
      >
        {options}
      </S>
      <S
        isMulti
        label="Countries visited"
        name="visited"
        placeholder="Select the countries"
        isRequired
        errorMessage="Select at least one country"
      >
        {options}
      </S>
      <Button type="submit" label="Send" />
    </Form>
  ),
};
