import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider } from './Divider';

const meta = {
  title: 'Components/Divider',
  component: Divider,
  tags: ['autodocs'],
  args: { orientation: 'horizontal', size: 'sm' },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    decorative: { control: 'boolean' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Separates content into clear groups.',
          '',
          'Every Divider takes up 4px (`space-1`) across its axis, so it stays on the 4px grid and changing `size` never shifts the layout. Inside sits a centred line in `Border/Neutral/Subtle` with rounded ends. `size` sets the line: `sm` 1px (the default), `md` 2px, `lg` 4px. A horizontal Divider fills the width of its container and a vertical one fills its height. The space on each side comes from the parent layout’s `gap`.',
          '',
          '**Accessibility.** It is React Aria’s `Separator` (`role="separator"` with `aria-orientation`). A purely decorative divider can set `decorative`, which hides it from screen readers.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: (args) => (
    <div className="flex w-80 flex-col gap-3 body-md-regular text-neutral-default">
      <p>Above</p>
      <Divider {...args} />
      <p>Below</p>
    </div>
  ),
};

export const Vertical: Story = {
  args: { orientation: 'vertical' },
  render: (args) => (
    <div className="flex h-10 items-center gap-3 body-md-regular text-neutral-default">
      <span>Left</span>
      <Divider {...args} />
      <span>Right</span>
    </div>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-6 body-sm-regular text-neutral-subtle">
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} className="flex flex-col gap-1">
          <span>
            {size}: {{ sm: '1px', md: '2px', lg: '4px' }[size]}
          </span>
          <Divider size={size} />
        </div>
      ))}
    </div>
  ),
};

export const Decorative: Story = {
  args: { decorative: true },
  render: Horizontal.render,
};
