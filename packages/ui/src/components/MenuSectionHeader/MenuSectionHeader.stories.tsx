import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider } from '../Divider';
import { MenuPanel } from '../Menu/Menu';
import { MenuItem, MenuSection } from '../MenuItem';
import { MenuSectionHeader } from './MenuSectionHeader';

const meta = {
  title: 'Components/MenuSectionHeader',
  component: MenuSectionHeader,
  tags: ['autodocs'],
  args: { label: 'Sort by' },
  argTypes: { label: { control: 'text' } },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'Names a group of MenuItems in a Menu, such as “Sort by”. Not used on its own.',
          '',
          '**Look.** `body/xs/xs-bold` in `Text/Neutral/Subtlest`, 32px tall (`size-lg`), 12px side padding (`space-3`), the same in every Menu size. Put a Divider between sections.',
          '',
          '**Code.** Inside React Aria’s `MenuSection`, which labels the group for screen readers: `<MenuSection><MenuSectionHeader label="Sort by" />…items…</MenuSection>`.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof MenuSectionHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {
  render: ({ label }) => (
    <div className="w-full max-w-xs">
      <MenuPanel aria-label="Playground">
        <MenuSection>
          <MenuSectionHeader label={label} />
          <MenuItem id="name" label="Name" />
          <MenuItem id="date" label="Date" />
        </MenuSection>
      </MenuPanel>
    </div>
  ),
};

export const TwoSections: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="w-full max-w-xs">
      <MenuPanel aria-label="Two sections">
        <MenuSection>
          <MenuSectionHeader label="Sort by" />
          <MenuItem id="name" label="Name" />
          <MenuItem id="date" label="Date" />
        </MenuSection>
        <Divider />
        <MenuSection>
          <MenuSectionHeader label="View" />
          <MenuItem id="list" label="List" />
          <MenuItem id="grid" label="Grid" />
        </MenuSection>
      </MenuPanel>
    </div>
  ),
};
