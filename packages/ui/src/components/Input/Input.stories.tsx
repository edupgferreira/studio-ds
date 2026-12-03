import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Mail, Phone, Search } from 'lucide-react';
import { fieldIconControl, hideProps, iconArg } from '../../utils/docsProps';
import { Input, type InputProps } from './Input';

const meta = {
  title: 'Components/Input',
  component: Input,
  tags: ['autodocs'],
  args: {
    size: 'md',
    validation: 'none',
    label: 'Label',
    placeholder: 'Placeholder',
    description: 'Auxiliary text',
    optional: false,
    hideLabel: false,
    type: 'text',
    iconBefore: iconArg('none'),
    revealable: false,
    clearable: false,
    isDisabled: false,
    isReadOnly: false,
  },
  argTypes: {
    ...hideProps(
      'autoFocus',
      'onFocus',
      'onBlur',
      'maxLength',
      'minLength',
      'pattern',
      'inputMode',
      'id',
      'aria-label',
      'aria-describedby',
    ),
    size: { control: 'inline-radio', options: ['md', 'lg'] },
    validation: { control: 'inline-radio', options: ['none', 'error'] },
    label: { control: 'text' },
    hideLabel: { control: 'boolean' },
    placeholder: { control: 'text' },
    description: { control: 'text' },
    optional: { control: 'boolean' },
    // Figma's iconBefore is a boolean with an icon swap. Here it is a select of the icons that suit the types.
    iconBefore: fieldIconControl,
    // Code only (Figma has no type variant). A select, so the options are the six real types.
    type: { control: 'select', options: ['text', 'email', 'tel', 'url', 'password', 'search'] },
    revealable: { control: 'boolean' },
    showPasswordLabel: { control: 'text' },
    hidePasswordLabel: { control: 'text' },
    autoComplete: { control: 'text' },
    clearable: { control: 'boolean' },
    isDisabled: { control: 'boolean' },
    isReadOnly: { control: 'boolean' },
    value: { control: 'text' },
    defaultValue: { control: false },
    onChange: { control: false },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A single-line text field.',
          '',
          '**Sizes.** `md` is 40px with `radius-md`; `lg` is 48px with `radius-lg`. Both have `space-3` side padding and a `space-2` gap between the icon, the text and the buttons. The text is `field/md-regular` for `md` (16px on phones so iOS Safari never zooms, 14px from 768px up) and always 16px for `lg`.',
          '',
          '**Look.** A 1px `Border/Neutral/Strong` border on `Background/Neutral/Base`, drawn inside so the padding is measured from the outer edge. Hover uses `Background/Neutral/Base Hover` and `Border/Neutral/Strong Hover`; focus keeps the Strong Hover border and shows the focus ring on the edge. The label is semibold with “(optional)” in `Text/Neutral/Subtlest`; the description sits under the field in `Text/Neutral/Subtlest`.',
          '',
          '**Validation.** `validation="error"` shows a `Border/Danger/Default` border, a red StatusIcon at the end of the field (decorative, before the clear button) and the description in `Text/Danger/Default`, and sets `aria-invalid`. The focus ring then sits 2px outside so the red border stays visible. Use the description as the message.',
          '',
          '**States.** `isReadOnly` keeps the value readable and focusable on a `Background/Neutral/Subtle` fill. `isDisabled` greys everything out.',
          '',
          '**Icon and clearing.** `iconBefore` is a 20px icon at the start. `clearable` shows a CloseButton (sm, “Clear”) once the field has a value, never when read-only; focus goes back to the field after clearing, and Esc clears too. It is built on React Aria’s `SearchField`, so a search box is an Input with `iconBefore` and `clearable`.',
          '',
          '**Type.** `type` is code only (Figma has no type variant): `text`, `email`, `tel`, `url`, `password` or `search`. It sets the phone keyboard, autofill and the browser’s own checks, not the look, so pair it with `autoComplete`. A search box is an Input with `iconBefore` and `clearable`.',
          '',
          '**Password.** `revealable` (for `type="password"`) adds an IconButton (sm, tertiary, circle) at the end of the field: `eye` while the password is hidden and `eye-off` while it shows. It is a `<button type="button">` whose `aria-label` switches between `showPasswordLabel` (“Show password”) and `hidePasswordLabel` (“Hide password”), so both can be translated. It switches the input between `type="password"` and `type="text"`, keeps focus on the button and is disabled with the field. Pair it with `autoComplete="current-password"` (sign in) or `"new-password"` (sign up).',
          '',
          '**Accessibility.** Built on React Aria’s `TextField` (a native `<input>` with a `<label>`). `hideLabel` hides the label visually and keeps it for screen readers. The description is linked with `aria-describedby`, and the StatusIcon and icon are `aria-hidden`.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

// The value control seeds a field you can still type in: it follows the control, and the field
// keeps what you type until the control changes again.
function Typing(args: InputProps) {
  const [value, setValue] = useState(args.value ?? '');
  useEffect(() => setValue(args.value ?? ''), [args.value]);
  return <Input {...args} value={value} onChange={setValue} />;
}

export const Playground: Story = {
  render: (args) => (
    <div className="max-w-xs">
      <Typing {...args} />
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex max-w-xs flex-col gap-6">
      <Input {...args} size="md" label="md" />
      <Input {...args} size="lg" label="lg" />
    </div>
  ),
};

export const States: Story = {
  render: (args) => (
    <div className="grid max-w-3xl grid-cols-1 gap-6 md:grid-cols-2">
      <Input {...args} label="Default" />
      <Input {...args} label="Filled" defaultValue="Value" />
      <Input {...args} label="Read-only" defaultValue="Value" isReadOnly />
      <Input {...args} label="Disabled" isDisabled />
      <Input {...args} label="Disabled filled" defaultValue="Value" isDisabled clearable />
      <Input {...args} label="Error" validation="error" description="This field has a problem" />
      <Input
        {...args}
        label="Error filled"
        defaultValue="Value"
        validation="error"
        description="This field has a problem"
        clearable
      />
    </div>
  ),
};

export const WithIcon: Story = {
  render: (args) => (
    <div className="flex max-w-xs flex-col gap-6">
      <Input {...args} label="Search" iconBefore={Search} placeholder="Search" clearable />
      <Input {...args} label="Email" iconBefore={Mail} type="email" size="lg" />
    </div>
  ),
};

export const Clearable: Story = {
  render: (args) => (
    <div className="max-w-xs">
      <Input {...args} label="Clearable" clearable defaultValue="Clear me" />
    </div>
  ),
};

export const HiddenLabel: Story = {
  render: (args) => (
    <div className="max-w-xs">
      <Input {...args} label="Search the site" hideLabel iconBefore={Search} placeholder="Search" />
    </div>
  ),
};

// The Types section in Figma: type is code only, so these show what to set for each one.
export const TypeSearch: Story = {
  name: 'Type: search',
  render: (args) => (
    <div className="max-w-xs">
      <Input
        {...args}
        label="Search"
        type="search"
        iconBefore={Search}
        clearable
        defaultValue="case studies"
        placeholder={undefined}
        description={undefined}
      />
    </div>
  ),
};

export const TypePassword: Story = {
  name: 'Type: password',
  render: (args) => (
    <div className="max-w-xs">
      <Input
        {...args}
        label="Password"
        type="password"
        revealable
        autoComplete="current-password"
        defaultValue="••••••••••"
        placeholder={undefined}
        description={undefined}
      />
    </div>
  ),
};

export const TypePasswordShown: Story = {
  name: 'Type: password, shown',
  render: (args) => (
    <div className="max-w-xs">
      <Input
        {...args}
        label="Password"
        type="password"
        revealable
        autoComplete="current-password"
        defaultValue="studio-2026"
        placeholder={undefined}
        description={undefined}
      />
    </div>
  ),
  // Presses the reveal button once, so the story shows the shown state.
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('button[aria-label="Show password"]')?.click();
  },
};

export const TypeEmail: Story = {
  name: 'Type: email',
  render: (args) => (
    <div className="max-w-xs">
      <Input
        {...args}
        label="Email"
        type="email"
        iconBefore={Mail}
        autoComplete="email"
        placeholder="name@example.com"
        description={undefined}
      />
    </div>
  ),
};

export const TypeTel: Story = {
  name: 'Type: tel',
  render: (args) => (
    <div className="max-w-xs">
      <Input
        {...args}
        label="Phone"
        type="tel"
        iconBefore={Phone}
        autoComplete="tel"
        placeholder="+44 7700 900123"
        description={undefined}
      />
    </div>
  ),
};
