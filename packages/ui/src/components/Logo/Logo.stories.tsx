import type { Meta, StoryObj } from '@storybook/react-vite';
import { Logo } from './Logo';

const meta = {
  title: 'Components/Logo',
  component: Logo,
  tags: ['autodocs'],
  args: { size: 'md' },
  argTypes: {
    size: { control: 'select', options: ['md', 'lg', 'xl', '2xl', '4xl'] },
    label: { control: 'text', table: { category: 'Accessibility labels' } },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'The Edu Ferreira Studio logo mark: a tile with the mark inside it.',
          '',
          '**Browser tabs and home screens.** Use the files in `src/brand` (`pnpm icons`), not the Logo: they are drawn for those sizes.',
          '',
          '**Colour.** The tile is `Background/Neutral/Strong` and the mark `Icon/Neutral/Inverse`, so it flips by itself in Dark mode (a near-white tile with a dark mark).',
          '',
          '**Sizes.** `md` 24px, `lg` 32px, `xl` 40px, `2xl` 48px, `4xl` 64px. The mark scales with the tile and the corner radius steps up with the size: `radius-xs` for md and lg, `radius-sm` for xl and 2xl, `radius-md` for 4xl. Figma also smooths the corners, which CSS cannot do.',
          '',
          '**Accessibility.** Inside a link or button that has its own name (the NavBar’s “Home” link) leave `label` out: the Logo is hidden from screen readers. On its own, set `label` and it becomes an image with that name.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = { args: { label: 'Edu Ferreira Studio' } };

export const Sizes: Story = {
  render: (args) => (
    <div className="flex items-end gap-6">
      {(['md', 'lg', 'xl', '2xl', '4xl'] as const).map((size) => (
        <Logo key={size} {...args} size={size} label={`Logo ${size}`} />
      ))}
    </div>
  ),
};

export const WithLabel: Story = {
  args: { label: 'Edu Ferreira Studio', size: '2xl' },
};

export const InALink: Story = {
  render: (args) => (
    <a
      href="#home"
      aria-label="Home"
      className="inline-flex outline-none focus-visible:focus-ring-outside"
    >
      <Logo {...args} />
    </a>
  ),
};
