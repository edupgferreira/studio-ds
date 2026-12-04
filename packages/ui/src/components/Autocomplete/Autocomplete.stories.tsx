import type { Meta, StoryObj } from '@storybook/react-vite';
import { Form } from 'react-aria-components';
import { Button } from '../Button';
import { MenuItem } from '../MenuItem';
import { autocompleteIconControl, hideProps, iconArg } from '../../utils/docsProps';
import { Autocomplete } from './Autocomplete';

const sizes = ['md', 'lg'] as const;

const topics = [
  'Brand identity',
  'Design systems',
  'Mobile app',
  'Motion design',
  'Product strategy',
  'Web accessibility',
];

const suggestions = topics.map((topic) => <MenuItem key={topic} id={topic} label={topic} />);

const meta = {
  title: 'Components/Autocomplete',
  component: Autocomplete,
  tags: ['autodocs'],
  args: {
    size: 'md',
    validation: 'none',
    label: 'Search case studies',
    placeholder: 'Search',
    description: 'Auxiliary text',
    optional: false,
    hideLabel: false,
    iconBefore: iconArg('search'),
    clearable: true,
    isLoading: false,
    isDisabled: false,
    errorMessage: 'Choose one of the suggestions',
    defaultValue: 'none' as never,
    children: 'topics' as never,
  },
  argTypes: {
    ...hideProps('name', 'aria-label'),
    size: { control: 'inline-radio', options: sizes },
    validation: { control: 'inline-radio', options: ['none', 'error'] },
    label: { control: 'text' },
    hideLabel: { control: 'boolean' },
    placeholder: { control: 'text' },
    description: { control: 'text' },
    optional: { control: 'boolean' },
    isRequired: { control: 'boolean' },
    errorMessage: { control: 'text', if: { arg: 'validation', eq: 'error' } },
    // On by default, with the search icon. Off removes it.
    iconBefore: autocompleteIconControl,
    clearable: { control: 'boolean' },
    isLoading: { control: 'boolean' },
    isDisabled: { control: 'boolean' },
    value: { table: { disable: true } },
    defaultValue: {
      name: 'initial value',
      control: 'select',
      options: ['none', 'short text', 'matching text'],
      mapping: { none: undefined, 'short text': 'Ad', 'matching text': 'Design' },
      description: 'The text the field starts with. It stays editable.',
    },
    onChange: { control: false },
    onSelect: { control: false },
    children: {
      name: 'suggestions',
      control: 'select',
      options: ['topics', 'few', 'none'],
      mapping: { topics: suggestions, few: suggestions.slice(0, 2), none: [] },
      description: 'Ready-made suggestions. With none, typing shows the empty message.',
    },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A text field that suggests matches as people type, such as searching case studies. People can pick a suggestion or keep their own text. To choose from a fixed list, use `Select`; for a plain search box with no suggestions, use `Input` with `iconBefore` and `clearable`.',
          '',
          '**Field.** Built like `Input`: `md` is 40px (`radius-md`), `lg` 48px (`radius-lg`). `md` text is `field/md-regular` (16px on phones so iOS never zooms, 14px from 768px up); `lg` is always 16px. The search icon and the Clear button are on by default (`iconBefore={null}` and `clearable={false}` remove them); Clear shows once there is text. There is no chevron: suggestions appear only as people type.',
          '',
          '**Suggestions.** Typing opens a Menu 8px below, as wide as the field, of `MenuItem`s with an `id` each. The list is filtered as people type, and the part of each label that matches is semibold. Arrow keys move through it, Enter picks (the label becomes the text and `onSelect` gets the `id`), and Esc closes it, then clears the text. When nothing matches, or while loading, it shows a `MenuMessage`.',
          '',
          '**Value.** The text is the value: pass `value` and `onChange` (controlled) or `defaultValue`.',
          '',
          '**States.** `validation="error"` shows a red border, a red `StatusIcon` and a red message, and the focus ring moves 2px outside. `isLoading` shows a Spinner before the Clear button, sets `aria-busy`, and shows “Loading…” while there are no suggestions. `isDisabled` uses the disabled tokens.',
          '',
          '**Required and optional (decision 058).** `isRequired` adds `aria-required` and validates on submit through React Aria’s form validation, inside a React Aria `Form`; required fields aren’t marked, and `optional` adds “(optional)” after the label (never both: it warns in development). No error shows on load, on first focus or when someone tabs past it empty. After a failed submit it shows `validation="error"` with `errorMessage` in place of the description (“Enter a topic”, never “This field is required”), focus moves to the first field with an error, and the error clears as soon as the value is valid. See the Required story and the Form story of Input.',
          '**Accessibility.** React Aria’s `Autocomplete` with a `SearchField`: the arrow keys move a virtual focus through the Menu while real focus stays in the text field. The description is linked with `aria-describedby`.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Autocomplete>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: (args) => <Autocomplete {...args} key={String(args.defaultValue)} />,
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-col gap-6">
      {sizes.map((size) => (
        <Autocomplete
          {...args}
          key={size}
          size={size}
          label={`Size ${size}`}
          description={undefined}
        />
      ))}
    </div>
  ),
};

export const States: Story = {
  render: (args) => (
    <div className="flex flex-col gap-6">
      <Autocomplete {...args} label="Default" description={undefined} />
      <Autocomplete {...args} label="Filled" description={undefined} defaultValue="Design" />
      <Autocomplete {...args} label="Error" validation="error" description="Enter a topic." />
      <Autocomplete
        {...args}
        label="Loading"
        isLoading
        description={undefined}
        defaultValue="Des"
      />
      <Autocomplete {...args} label="Disabled" isDisabled description={undefined} />
      <Autocomplete
        {...args}
        label="Disabled filled"
        isDisabled
        description={undefined}
        defaultValue="Design"
      />
    </div>
  ),
};

export const WithoutIcon: Story = {
  args: { iconBefore: iconArg('none'), clearable: false },
};

export const HiddenLabel: Story = {
  args: { hideLabel: true, description: undefined },
};

export const Loading: Story = {
  tags: ['!autodocs'],
  args: { isLoading: true, children: 'none' as never },
};

// Required (decision 058): submit empty and the field shows its message. Nothing is marked.
export const Required: Story = {
  tags: ['!autodocs'],
  render: (args) => (
    <Form
      validationBehavior="native"
      onSubmit={(e) => e.preventDefault()}
      className="flex max-w-sm flex-col gap-6"
    >
      <Autocomplete
        {...args}
        name="topic"
        label="Topic"
        description={undefined}
        isRequired
        errorMessage="Enter a topic"
      >
        {suggestions}
      </Autocomplete>
      <Button type="submit" label="Send" />
    </Form>
  ),
};
