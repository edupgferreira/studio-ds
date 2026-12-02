import type { Meta, StoryObj } from '@storybook/react-vite';
import { Spinner } from './Spinner';

const meta = {
  title: 'Components/Spinner',
  component: Spinner,
  tags: ['autodocs'],
  args: { size: 'md', tone: 'highlight' },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    tone: { control: 'inline-radio', options: ['highlight', 'current'] },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'The loading indicator: Figma’s `loader-circle` icon, turning once a second. It is used inside Button, IconButton and Select while they load, and is not a component of its own in Figma.',
          '',
          '**Colour.** `highlight` is `Icon/Highlight/Default`, for neutral surfaces (subtle, secondary and tertiary buttons, Select, unselected IconButtons). `current` follows the text colour, for strong fills (primary, danger, highlight, selected IconButton).',
          '',
          '**Accessibility.** It is always `aria-hidden`. The parent says what is loading with `aria-busy`. It keeps turning under `prefers-reduced-motion`: a turning indicator is not decorative movement.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Spinner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-center gap-4">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <Spinner key={size} {...args} size={size} />
      ))}
    </div>
  ),
};

export const Tones: Story = {
  render: (args) => (
    <div className="flex items-center gap-4">
      <Spinner {...args} tone="highlight" />
      <span className="text-neutral-default">
        <Spinner {...args} tone="current" />
      </span>
    </div>
  ),
};
