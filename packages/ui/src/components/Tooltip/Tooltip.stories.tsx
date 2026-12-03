import type { Meta, StoryObj } from '@storybook/react-vite';
import { Bookmark } from 'lucide-react';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { Tooltip, TooltipBubble, TooltipTrigger, type TooltipProps } from './Tooltip';

const placements = ['top', 'bottom', 'left', 'right'] as const;

const meta: Meta<TooltipProps> = {
  title: 'Components/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
  args: { label: 'Save for later', placement: 'top' },
  argTypes: {
    label: { control: 'text' },
    placement: {
      control: 'inline-radio',
      options: placements,
      description:
        'Code only. Top by default; it flips when there is no room. The Playground shows the bubble alone, so use “On a trigger” to see it move.',
      table: { disable: true },
    },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A short label that appears on hover or keyboard focus to name or explain a control. Not for essential or interactive content: touch users never see it.',
          '',
          '**Look.** `Background/Neutral/Strong`, `radius-sm`, 4px by 8px padding (`space-1` by `space-2`), `body/xs/xs-regular` in `Text/Neutral/Inverse` (the Tooltip’s fill is near-white in Dark, so the text flips with it; `On Solid` would not), centred. At most `container-xs` (240px) wide: a longer label wraps to two lines, then truncates. No arrow. It sits 8px (`space-2`) from the trigger.',
          '',
          '**Motion.** It shows after `delay-tooltip` (700ms) on hover, then fades in at `duration-fast` with `ease-enter` and out with `ease-exit`. It shows straight away on keyboard focus, and the next tooltip shows at once while one is open. Esc closes it.',
          '',
          '**Code.** `<TooltipTrigger><IconButton … /><Tooltip label="…" /></TooltipTrigger>`, on React Aria’s `TooltipTrigger` (delay set to `delay-tooltip`). `role="tooltip"`, linked to the trigger with `aria-describedby`. An icon-only trigger keeps its own accessible name (IconButton’s `label`).',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<TooltipProps>;

export const Playground: Story = {
  render: ({ label }) => <TooltipBubble label={label} />,
};

export const OnATrigger: Story = {
  name: 'On a trigger',
  render: ({ label, placement }) => (
    <div className="flex items-center gap-4 p-10">
      <TooltipTrigger>
        <IconButton icon={Bookmark} label="Bookmark" variant="secondary" />
        <Tooltip label={label} placement={placement} />
      </TooltipTrigger>
      <TooltipTrigger>
        <Button label="Hover or focus me" variant="secondary" />
        <Tooltip label="A tooltip never holds essential information" placement={placement} />
      </TooltipTrigger>
    </div>
  ),
};

export const LongLabel: Story = {
  tags: ['!autodocs'],
  render: () => (
    <TooltipBubble label="A very long label wraps onto a second line and is cut off after two lines, so keep tooltips short and put anything essential on the page itself instead of in here." />
  ),
};
