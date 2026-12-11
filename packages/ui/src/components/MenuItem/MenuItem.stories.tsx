import type { ComponentType } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowLeftRight, Copy, Globe, Pencil, Star, Trash } from 'lucide-react';
import { iconArg, menuItemIconControl } from '../../utils/docsProps';
import { MenuPanel } from '../Menu/Menu';
import { MenuItem, MenuSection, type MenuItemProps } from './MenuItem';
import { MenuSectionHeader } from '../MenuSectionHeader';

const sizes = ['sm', 'md', 'lg'] as const;

// `selection` and `selected` are Figma properties of the item. In code they come from the Menu's
// `selectionMode` and `selectedKeys`; the stories turn the two properties into those.
type Args = MenuItemProps & { selection: 'none' | 'check'; selected: boolean };

const meta: Meta<Args> = {
  title: 'Components/MenuItem',
  component: MenuItem as ComponentType<Args>,
  tags: ['autodocs'],
  args: {
    id: 'item',
    label: 'Label',
    iconBefore: iconArg('none'),
    iconAfter: iconArg('none'),
    size: 'md',
    variant: 'default',
    selection: 'none',
    selected: false,
    description: 'A few words',
    shortcut: '⌘E',
    tag: 'New',
    showCheck: false,
  },
  argTypes: {
    label: { control: 'text' },
    size: { control: 'inline-radio', options: sizes },
    variant: { control: 'inline-radio', options: ['default', 'danger'] },
    selection: {
      control: 'inline-radio',
      options: ['none', 'check'],
      description:
        'Figma’s `selection`. In code it is the Menu’s `selectionMode`: none for actions, a single choice for a check. `checkbox` and `radio` come with the Checkbox and Radio.',
    },
    selected: {
      control: 'boolean',
      description: 'Figma’s `selected`. In code it follows the Menu’s `selectedKeys`.',
    },
    description: { control: 'text', description: 'A few words under the label. Empty hides it.' },
    shortcut: { control: 'text', description: 'For example ⌘E. Empty hides it.' },
    tag: { control: 'text', description: 'The text of a Tag at the end. Empty hides it.' },
    // Figma has an on/off switch. In code it takes an icon component.
    iconBefore: menuItemIconControl,
    // Figma’s `iconAfter` switch. After the label, before the tag and shortcut; not with a submenu.
    iconAfter: menuItemIconControl,
    showCheck: {
      control: 'boolean',
      if: { arg: 'selection', eq: 'check' },
      description:
        'Shows the trailing check on the selected item, and keeps its space on the others. Off by default: the fill and the semibold label mark the choice.',
    },
    isDisabled: { control: 'boolean' },
    onAction: { action: 'action' },
    id: { table: { disable: true } },
    href: { table: { disable: true } },
    target: { table: { disable: true } },
    rel: { table: { disable: true } },
    textValue: { table: { disable: true } },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'One item in a Menu: an action in a menu or BottomSheet, or a choice. Items take the Menu’s size, so use items of the same size as the Menu.',
          '',
          '**Sizes.** At least 32, 40 or 48px tall (`size-lg`, `size-xl`, `size-2xl`), growing with a description. The radius is the Menu’s minus its 8px padding, so the corners nest: `radius-xs` (sm, md), `radius-sm` (lg). The text is `field/md-regular` (sm, md) or `body/md/md-regular` (lg).',
          '',
          '**States.** Hover is also the keyboard-active item: `Background/Neutral/Base Hover`. `isDisabled` uses `Text/Neutral/Disabled`; a disabled selected item drops the fill but keeps the semibold label, so the choice still shows. `variant="danger"` (`Text/Danger/Default`, hover `Background/Danger/Subtlest`) is for destructive actions and only goes with an item that has no selection. Keep danger labels explicit (“Delete project”).',
          '',
          '**Selection.** With a single choice (`selectionMode="single"` on the Menu) the selected item has `Background/Highlight/Subtle`, and a semibold label, and keeps that fill on hover. There is no check and no space for one. `showCheck` (off by default) adds the trailing check on the selected item, and the others keep its space so the labels line up. `aria-selected` is the same either way. With several choices (`selectionMode="multiple"` on the Menu, or a Select with `isMulti`) the item is in `checkbox` mode: a leading Checkbox (16px, or 20px in `lg`) that is filled for chosen items, with no selected fill and a regular label. The Checkbox is decorative (`aria-hidden`); `aria-selected` or `aria-checked` carries the state. The `radio` mode comes later, with the Radio.',
          '',
          '**Parts.** `iconBefore` (an icon component), `description` (a few words, especially in sm), then `iconAfter` (an icon component with the same size and colour, straight after the label, so the label pushes it to the end; the NavBar’s language link uses arrow-left-right), then at the end in this order: `tag`, `shortcut`, a chevron when the item opens a submenu (wrap the item and a Menu in React Aria’s `SubmenuTrigger`).',
          '',
          '**Code.** React Aria’s `MenuItem` (`role="menuitem"`; `menuitemradio` or `menuitemcheckbox` with a selection). The accessible name is everything the item shows (label, description and shortcut), so it matches what people see. Use `onAction`.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<Args>;

export const Playground: Story = {
  render: ({ selection, selected, size, ...args }) => (
    <div className="w-full max-w-xs">
      <MenuPanel
        aria-label="Playground"
        size={size}
        selectionMode={selection === 'check' ? 'single' : 'none'}
        selectedKeys={selection === 'check' && selected ? ['item'] : []}
      >
        <MenuItem {...args} size={size} id="item" />
        <MenuItem id="other" label="Another item" size={size} />
      </MenuPanel>
    </div>
  ),
};

export const Sizes: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="flex flex-wrap items-start gap-6">
      {sizes.map((size) => (
        <div key={size} className="w-full max-w-xs">
          <MenuPanel aria-label={`Size ${size}`} size={size}>
            <MenuItem id="a" label={`Size ${size}`} description="A few words" />
            <MenuItem id="b" label="With an icon" iconBefore={Pencil} />
          </MenuPanel>
        </div>
      ))}
    </div>
  ),
};

export const Parts: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="w-full max-w-sm">
      <MenuPanel aria-label="Parts">
        <MenuItem id="edit" label="Edit" iconBefore={Pencil} shortcut="⌘E" />
        <MenuItem id="copy" label="Duplicate" iconBefore={Copy} description="Makes a copy" />
        <MenuItem id="star" label="Star" iconBefore={Star} tag="New" />
        <MenuItem id="lang" label="Português" iconBefore={Globe} iconAfter={ArrowLeftRight} />
        <MenuItem id="off" label="Disabled" isDisabled />
        <MenuItem id="delete" label="Delete project" iconBefore={Trash} variant="danger" />
      </MenuPanel>
    </div>
  ),
};

export const InASection: Story = {
  tags: ['!autodocs'],
  render: () => (
    <div className="w-full max-w-xs">
      <MenuPanel aria-label="Sections">
        <MenuSection>
          <MenuSectionHeader label="Sort by" />
          <MenuItem id="name" label="Name" />
          <MenuItem id="date" label="Date" />
        </MenuSection>
      </MenuPanel>
    </div>
  ),
};
