import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Copy, Pencil, Trash } from 'lucide-react';
import { MenuTrigger, SubmenuTrigger, type Selection } from 'react-aria-components';
import { Button } from '../Button';
import { Divider } from '../Divider';
import { MenuItem, MenuSection } from '../MenuItem';
import { MenuMessage } from '../MenuMessage';
import { MenuSectionHeader } from '../MenuSectionHeader';
import { Menu, MenuPanel, type MenuProps } from './Menu';

const sizes = ['sm', 'md', 'lg'] as const;

const meta: Meta<MenuProps> = {
  title: 'Components/Menu',
  component: Menu,
  tags: ['autodocs'],
  args: { size: 'md', isLoading: false, selectionMode: 'none', children: 'three actions' as never },
  argTypes: {
    size: { control: 'inline-radio', options: sizes },
    isLoading: { control: 'boolean' },
    selectionMode: {
      control: 'inline-radio',
      options: ['none', 'single'],
      description:
        'none for actions, single for one choice (drawn as a check). Multiple choices come with the Checkbox.',
    },
    onAction: { action: 'action' },
    children: {
      name: 'items',
      control: 'select',
      options: ['three actions', 'with sections', 'many (12)', 'empty'],
      description: 'Ready-made content for the Menu.',
    },
    'aria-label': { table: { disable: true } },
    'aria-labelledby': { table: { disable: true } },
    selectedKeys: { table: { disable: true } },
    defaultSelectedKeys: { table: { disable: true } },
    onSelectionChange: { table: { disable: true } },
    disabledKeys: { table: { disable: true } },
    renderEmptyState: { table: { disable: true } },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A floating list of MenuItems: a menu of actions opened from a button. (The options of a Select use the same look, and come with the Select.)',
          '',
          '**Look.** `Surface/Overlay`, a 1px `Border/Neutral/Subtle` line, 8px padding (`space-2`), 4px between items (`space-1`) and the medium shadow (`shadow-md`, which switches with the theme). `size` sets the radius to match the trigger: `radius-sm`, `radius-md` or `radius-lg`; use MenuItems of the same size, which take it from the Menu. It opens 8px (`space-2`) below its trigger and sits above overlays (`z-popover`).',
          '',
          '**Content.** MenuItems, grouped with `MenuSection` and a `MenuSectionHeader` (24px tall, `size-md`), with a Divider between groups. When nothing matches or results are loading, give a MenuMessage to `renderEmptyState` and set `isLoading`.',
          '',
          '**Code.** A dropdown is a trigger (a Button, IconButton or NavBarItem) plus a Menu inside React Aria’s `MenuTrigger`: Enter runs the action, Esc closes and returns focus to the trigger. Arrow keys move, and typing jumps to an item.',
          '',
          '**Not done yet.** The list does not scroll after about six items: that needs a maximum-height token.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<MenuProps>;

const actions = (
  <>
    <MenuItem id="edit" label="Edit" iconBefore={Pencil} shortcut="⌘E" />
    <MenuItem id="copy" label="Duplicate" iconBefore={Copy} />
    <MenuItem id="delete" label="Delete project" iconBefore={Trash} variant="danger" />
  </>
);

// The Menu drawn on the page, so the controls show. Real menus open from a trigger.
const many = Array.from({ length: 12 }, (_, i) => (
  <MenuItem key={i} id={`item-${i}`} label={`Item ${i + 1}`} />
));
const sections = (
  <>
    <MenuSection>
      <MenuSectionHeader label="Project" />
      <MenuItem id="edit" label="Edit" iconBefore={Pencil} />
      <MenuItem id="copy" label="Duplicate" iconBefore={Copy} />
    </MenuSection>
    <MenuSection>
      <MenuSectionHeader label="Danger zone" />
      <MenuItem id="delete" label="Delete project" iconBefore={Trash} variant="danger" />
    </MenuSection>
  </>
);
const itemsFor = (name: unknown) =>
  name === 'with sections'
    ? sections
    : name === 'many (12)'
      ? many
      : name === 'empty'
        ? null
        : actions;

export const Playground: Story = {
  render: ({ size, isLoading, selectionMode, onAction, children }) => (
    <div className="w-full max-w-xs">
      <MenuPanel
        aria-label="Playground"
        size={size}
        isLoading={isLoading}
        selectionMode={selectionMode}
        defaultSelectedKeys={['edit']}
        onAction={onAction}
      >
        {itemsFor(children)}
      </MenuPanel>
    </div>
  ),
};

export const FromAButton: Story = {
  name: 'From a button',
  render: ({ size, onAction }) => (
    <MenuTrigger>
      <Button label="Actions" variant="secondary" />
      <Menu aria-label="Actions" size={size} onAction={onAction}>
        {actions}
      </Menu>
    </MenuTrigger>
  ),
};

export const Sizes: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {sizes.map((size) => (
        <div key={size} className="w-full max-w-xs">
          <MenuPanel aria-label={`Size ${size}`} size={size}>
            <MenuItem id="edit" label="Edit" />
            <MenuItem id="copy" label="Duplicate" />
            <MenuItem id="delete" label="Delete project" variant="danger" />
          </MenuPanel>
        </div>
      ))}
    </div>
  ),
};

export const Sections: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="w-full max-w-xs">
      <MenuPanel aria-label="Sections">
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

export const SingleChoice: Story = {
  name: 'Single choice',
  tags: ['!autodocs'],
  render: () => {
    const [selected, setSelected] = useState<Selection>(new Set(['name']));
    return (
      <div className="w-full max-w-xs">
        <MenuPanel
          aria-label="Sort by"
          selectionMode="single"
          selectedKeys={selected}
          onSelectionChange={setSelected}
        >
          <MenuItem id="name" label="Name" />
          <MenuItem id="date" label="Date" />
          <MenuItem id="size" label="Size" />
        </MenuPanel>
      </div>
    );
  },
};

export const SingleChoiceWithCheck: Story = {
  name: 'Single choice with check',
  tags: ['!autodocs'],
  render: () => {
    const [selected, setSelected] = useState<Selection>(new Set(['name']));
    return (
      <div className="w-full max-w-xs">
        <MenuPanel
          aria-label="Sort by with check"
          selectionMode="single"
          selectedKeys={selected}
          onSelectionChange={setSelected}
        >
          <MenuItem id="name" label="Name" showCheck />
          <MenuItem id="date" label="Date" showCheck />
          <MenuItem id="size" label="Size" showCheck />
        </MenuPanel>
      </div>
    );
  },
};

export const DisabledSelected: Story = {
  name: 'Disabled and selected',
  tags: ['!autodocs'],
  render: () => (
    <div className="w-full max-w-xs">
      <MenuPanel aria-label="Disabled and selected" selectionMode="single" selectedKeys={['date']}>
        <MenuItem id="name" label="Name" />
        <MenuItem id="date" label="Date" isDisabled />
        <MenuItem id="size" label="Size" isDisabled />
      </MenuPanel>
    </div>
  ),
};

export const Messages: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      <div className="w-full max-w-xs">
        <MenuPanel
          aria-label="Nothing found"
          renderEmptyState={() => <MenuMessage label="No results for ‘Zebra’" />}
        >
          {[]}
        </MenuPanel>
      </div>
      <div className="w-full max-w-xs">
        <MenuPanel
          aria-label="Loading"
          isLoading
          renderEmptyState={() => <MenuMessage variant="loading" />}
        >
          {[]}
        </MenuPanel>
      </div>
    </div>
  ),
};

export const Submenu: Story = {
  tags: ['!autodocs'],
  render: () => (
    <MenuTrigger>
      <Button label="File" variant="secondary" />
      <Menu aria-label="File">
        <MenuItem id="new" label="New" />
        <SubmenuTrigger>
          <MenuItem id="share" label="Share" />
          <Menu aria-label="Share">
            <MenuItem id="link" label="Copy link" />
            <MenuItem id="email" label="Email" />
          </Menu>
        </SubmenuTrigger>
      </Menu>
    </MenuTrigger>
  ),
};
