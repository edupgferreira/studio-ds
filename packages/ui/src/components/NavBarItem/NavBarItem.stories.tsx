import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { NavBarItem } from './NavBarItem';
import { buttonNoise, hideProps, hrefArg, hrefControl } from '../../utils/docsProps';

const meta = {
  title: 'Components/NavBarItem',
  component: NavBarItem,
  tags: ['autodocs'],
  args: { label: 'Projects', href: hrefArg('projects'), size: 'sm', iconAfter: false },
  argTypes: {
    ...hideProps(...buttonNoise, 'type'),
    label: { control: 'text' },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    isSelected: { control: 'boolean' },
    iconAfter: {
      control: 'boolean',
      description:
        'On: a button with a chevron, for an item that opens a Menu (no href). Off: a link.',
    },
    href: {
      ...hrefControl(),
      description: 'The link’s address. Used when iconAfter is off.',
    },
    onPress: { action: 'pressed' },
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'One link in the NavBar. It is not used on its own.',
          '',
          '**Sizes.** `sm` is 32px (`size-lg`) with `radius-sm`, side padding `space-2` and a `space-1` gap. It is the default, and the NavBar’s default size. `md` is 40px with `radius-md`, `space-3` padding and a `space-2` gap: the NavBar at `size="md"`. Each pairs with Buttons and IconButtons of the same size, so every control in the bar has one height. Inside a NavBar the bar’s `size` is the default (passed down by context) and a `size` on the item wins. The label is always 14px semibold (`body/sm/sm-semibold`).',
          '',
          '**States.** The label is `Text/Neutral/Subtle`. Hover (and pressed, on touch) has no fill: a 2px bar underlines the content while the pointer is over the item, in `Border/Highlight/Hover`, and the label and chevron don’t change. The bar fades in and out at `duration-fast` · `ease-standard` (the `hover-fade` utility). The current page or section (selected) has no fill: its label is `Text/Neutral/Default` and the chevron `Icon/Neutral/Default`, one step stronger than the other links, and a SelectedIndicator underlines the content: a `border-width-2` bar in `Border/Highlight/Default` with fully round ends (`radius-full`), inset by the side padding and `space-1` above the bottom edge. The violet bar is the only coloured part and the cue that doesn’t rely on colour (WCAG 1.4.1). On hover it has no fill either: the bar turns `Border/Highlight/Hover`, and the label and chevron stay neutral default. The weight never changes, so nothing shifts. Keyboard focus shows the focus ring on the edge, following the radius.',
          '',
          '**Link or menu.** With an `href` it is an `<a>` (React Aria `Link`). The current page or section sets `isSelected`, which adds `aria-current="page"`, or `aria-current="location"` when the `href` has a hash (a section of a page). Nothing is selected at the top of a one-page site; the bar is an absolutely positioned `::after` (the `indicator-bar` utility, a filled capsule), so it takes no layout space. With `iconAfter` it is a `<button>` with a 16px chevron-down for an item that opens a Menu. Put it inside React Aria’s `MenuTrigger`, which sets `aria-expanded` and `aria-haspopup="menu"`.',
          '',
          '**In the NavBar.** Items sit `space-2` (8px) apart, so neighbouring bars and focus rings never touch. The NavBar’s link row is `flex gap-2`; the item itself has no outer margin.',
          '',
          '**Accessibility.** Items go inside `<nav aria-label="Main">`. There is no disabled state in the design, so there is no `isDisabled` prop.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof NavBarItem>;

export default meta;
type Story = StoryObj<typeof meta>;

// iconAfter picks the element: on is the menu button (no href), off is the link.
export const Playground: Story = {
  render: ({ href, iconAfter, label, size, isSelected, onPress }) =>
    iconAfter ? (
      <NavBarItem label={label} size={size} isSelected={isSelected} onPress={onPress} iconAfter />
    ) : (
      <NavBarItem
        label={label}
        size={size}
        isSelected={isSelected}
        onPress={onPress}
        href={href ?? '#projects'}
      />
    ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <NavBarItem href="#sm" label="Small" size="sm" />
      <NavBarItem href="#md" label="Medium" size="md" />
    </div>
  ),
};

export const Selected: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <NavBarItem href="#sm" label="Small selected" size="sm" isSelected />
      <NavBarItem href="#md" label="Medium selected" size="md" isSelected />
    </div>
  ),
};

export const WithMenu: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <NavBarItem label="Sm menu" iconAfter size="sm" />
      <NavBarItem label="Md menu" iconAfter size="md" />
      <NavBarItem label="Selected menu" iconAfter isSelected />
    </div>
  ),
};

export const InANavBar: Story = {
  render: () => {
    const links = ['Work', 'About', 'Writing', 'Contact'];
    const [current, setCurrent] = useState<string>();
    return (
      <nav aria-label="Main" className="flex gap-2">
        {links.map((link) => (
          <NavBarItem
            key={link}
            href={`#${link.toLowerCase()}`}
            label={link}
            isSelected={link === current}
            onPress={() => setCurrent(link)}
          />
        ))}
      </nav>
    );
  },
};

export const Matrix: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
      {(['sm', 'md'] as const).flatMap((size) => [
        <NavBarItem key={`${size}-rest`} href={`#${size}`} label={`${size} rest`} size={size} />,
        <NavBarItem
          key={`${size}-selected`}
          href={`#${size}s`}
          label={`${size} selected`}
          size={size}
          isSelected
        />,
        <NavBarItem key={`${size}-menu`} label={`${size} menu`} size={size} iconAfter />,
        <NavBarItem
          key={`${size}-menu-selected`}
          label={`${size} menu selected`}
          size={size}
          iconAfter
          isSelected
        />,
      ])}
    </div>
  ),
};

export const PressCounter: Story = {
  render: (args) => {
    const [n, setN] = useState(0);
    return (
      <div className="flex items-center gap-4 body-md-regular text-neutral-default">
        <NavBarItem {...args} onPress={() => setN((v) => v + 1)} />
        <span>
          Presses: <output aria-label="Presses">{n}</output>
        </span>
      </div>
    );
  },
};
