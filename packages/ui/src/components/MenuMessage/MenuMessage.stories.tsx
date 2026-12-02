import type { Meta, StoryObj } from '@storybook/react-vite';
import { MenuPanel } from '../Menu/Menu';
import { MenuMessage } from './MenuMessage';

const meta = {
  title: 'Components/MenuMessage',
  component: MenuMessage,
  tags: ['autodocs'],
  args: { size: 'md', variant: 'empty', label: 'No results' },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['empty', 'loading'] },
    label: { control: 'text', description: 'The message, for `empty`.' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A message row inside a Menu when there is nothing to choose yet: no matches, or results still loading. It is not an option, so it can’t be focused or selected.',
          '',
          '**Look.** As tall as a MenuItem of the same size (`size-lg`, `size-xl`, `size-2xl`), 12px side padding, centred in the MenuItem text style and `Text/Neutral/Subtle`. `empty` shows a short message, for example “No results for ‘Zebra’”. `loading` shows a Spinner (`Icon/Highlight/Default`) and “Loading…” with a `space-2` gap. Use the Menu’s size.',
          '',
          '**Code.** Give it to the Menu’s `renderEmptyState` (an empty list, or the first load). Set `isLoading` on the Menu so the list has `aria-busy`; the Spinner is hidden from screen readers. In an Autocomplete, announce “No results” with a polite live region.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof MenuMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: ({ size, variant, label }) => (
    <div className="w-full max-w-xs">
      <MenuPanel
        aria-label="Playground"
        size={size}
        isLoading={variant === 'loading'}
        renderEmptyState={() => <MenuMessage size={size} variant={variant} label={label} />}
      >
        {[]}
      </MenuPanel>
    </div>
  ),
};

export const Variants: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {(['empty', 'loading'] as const).map((variant) => (
        <div key={variant} className="w-full max-w-xs">
          <MenuPanel
            aria-label={variant}
            isLoading={variant === 'loading'}
            renderEmptyState={() => <MenuMessage variant={variant} />}
          >
            {[]}
          </MenuPanel>
        </div>
      ))}
    </div>
  ),
};
