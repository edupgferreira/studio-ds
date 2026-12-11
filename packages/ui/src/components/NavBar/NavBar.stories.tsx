import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowLeftRight, Globe } from 'lucide-react';
import { accessibilityLabel, hrefArg, hrefControl } from '../../utils/docsProps';
import { Button } from '../Button';
import { Logo } from '../Logo';
import { Menu } from '../Menu';
import { MenuItem } from '../MenuItem';
import { NavBarItem } from '../NavBarItem';
import { ToolbarThemeButton, ToolbarThemeProvider } from '../../utils/ToolbarThemeButton';
import { NavBar, type NavBarProps } from './NavBar';

const links = ['Work', 'About', 'Experiments', 'Design system'];

const meta: Meta<NavBarProps> = {
  title: 'Components/NavBar',
  component: NavBar,
  tags: ['autodocs'],
  decorators: [ToolbarThemeProvider],
  args: {
    isScrolled: false,
    showDivider: true,
    logoHref: hrefArg('home'),
    homeLabel: 'Home',
    children: 'four links' as never,
    actions: 'one button' as never,
    utilities: 'theme button' as never,
    menuSelectedKey: 'Work',
    defaultMenuOpen: false,
    openMenuLabel: 'Open menu',
    closeMenuLabel: 'Close menu',
    skipLabel: 'Skip to content',
    skipHref: hrefArg('main'),
    navLabel: 'Main',
  },
  argTypes: {
    isScrolled: {
      control: 'boolean',
      description:
        'Figma’s `scrolled`. By default it follows the scroll position; this forces the 1px bottom line.',
    },
    showDivider: {
      control: 'boolean',
      description:
        'Shows the vertical Divider (32px tall) between the utilities and the main Button, from lg.',
    },
    logoHref: { ...hrefControl(), description: 'Where the logo link goes.' },
    homeLabel: accessibilityLabel(),
    logo: { control: false },
    // Slot presets: each option fills the slot with ready-made content.
    children: {
      name: 'links',
      control: 'select',
      options: ['four links', 'two links', 'none'],
      description: 'The main links (NavBarItems), and the same links in the phone menu.',
    },
    actions: {
      control: 'select',
      options: ['one button', 'two buttons', 'none'],
      description: 'The main action area from lg.',
    },
    utilities: {
      control: 'select',
      options: ['theme button', 'none'],
      description: 'The utilities before the divider from lg, and the theme button on phones.',
    },
    languageLabel: { control: false },
    languageMenu: { control: false },
    compactActions: { control: false },
    menu: { control: false },
    menuLanguage: { control: false },
    menuTitle: {
      control: 'text',
      description:
        'The visible header over the links in the phone menu. It also names the menu’s dialog. Default “Menu”.',
    },
    menuLanguageLabel: accessibilityLabel(),
    menuSelectedKey: {
      name: 'selected link',
      control: 'select',
      options: ['Work', 'About', 'Experiments', 'Design system'],
      description: 'The current page: `aria-current` and the checked row in the phone menu.',
    },
    menuActions: { control: false },
    isMenuOpen: { control: false },
    defaultMenuOpen: {
      control: 'boolean',
      description: 'Starts with the phone menu open. The menu button still toggles it.',
    },
    onMenuOpenChange: { control: false },
    openMenuLabel: accessibilityLabel(),
    closeMenuLabel: accessibilityLabel(),
    skipLabel: accessibilityLabel(),
    skipHref: hrefControl(false, ['main', 'top', 'projects']),
    navLabel: accessibilityLabel(),
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'The site’s top bar: logo, main links and actions. It stays at the top of the page (sticky).',
          '',
          '**From lg (1024px):** 64px tall, full width, with a centred container (`container-page`, side padding the Layout margin, gap `space-8`) holding the Logo, the links (NavBarItems, `space-2` apart so hover and selected fills never touch) and the actions (gap `space-3`): the language Button that opens a Menu (`languageLabel`, `languageMenu`), a tertiary theme IconButton (`utilities`), a 32px vertical Divider the NavBar adds (`showDivider`, on by default) and a primary Button (`actions`).',
          '',
          '**LanguageButton exception.** The language Button is a tertiary md Button (globe, code, chevron-down) with 8px side padding (`px-2`) instead of Button’s `px-4`. This is a NavBar-only exception (decision 045): Button stays closed, with no extra size or variant. The NavBar renders its own internal LanguageButton, built from React Aria’s Button and Button’s style map; height (40px), radius, 48px touch target and focus ring are Button’s.',
          '',
          '**Below lg:** 56px tall, with the Logo and two tertiary IconButtons: the theme (`compactActions`) and the menu button, which shows when `menu` is given.',
          '',
          '**NavBarMenu.** The menu button opens NavBarMenu, a full-page menu below the bar (not a BottomSheet: it has no handle, scrim or drag, and it replaces the page instead of sitting over it). It is an internal subcomponent the NavBar renders: `menu` holds its MenuItems (lg, the current page checked through `menuSelectedKey`), under a visible “Menu” MenuSectionHeader (`menuTitle`), then a Divider and the language link (`menuLanguage`, with `hrefLang`, a globe before and arrow-left-right after) in its own section, `space-2` apart; `menuActions` holds the main action, a primary lg Button at full width, pinned to the bottom. It fills the screen below the 56px bar on Surface/Base, with the Layout margin at the sides, `space-6` at the top and `space-8` at the bottom, in the overlay layer (`z-overlay`) with the bar above it and no scrim. It fades in at `duration-moderate` (`ease-enter`) and out at `duration-fast` (`ease-exit`), and the menu slides up from below with it (`motion-safe` only), so reduced motion keeps just the fade. The bar shows Figma’s `menuOpen` as x in place of the menu icon (`isMenuOpen`, or `defaultMenuOpen` to start open).',
          '',
          '**Look.** `Surface/Blur Strong` (92%: white in Light, the page grey in Dark) with the bar blur (`blur-bar`), so large type scrolling behind it stays a faint tint. Under `prefers-reduced-transparency: reduce` the bar is `Surface/Base` and has no blur (`bg-blur-strong` and `blur-bar` handle it, nothing is written per component). `isScrolled` adds a 1px `Border/Neutral/Subtle` bottom line, drawn so it never moves anything; by default it follows the scroll position.',
          '',
          '**Code.** `<header>` with `<nav aria-label="Main">`. The current link has `aria-current="page"`, and a “Skip to content” link comes first (it shows on focus). The logo is a link named “Home”. The language Button opens a Menu whose items link to the translated page (`lang` and `hreflang`), each labelled in its own language. The theme IconButton is `ThemeButton`: it sets `data-theme` on `<html>`, follows `prefers-color-scheme` until the visitor chooses, stores the choice and swaps its icon (moon in Light, sun in Dark) and its label (“Switch to dark theme” / “Switch to light theme”, both props). In these stories it is wired to the toolbar theme. The bar switches in CSS at lg (`h-14 lg:h-16`; links and actions from lg, `compactActions` and the menu button below).',
          '',
          '**Menu code.** React Aria `Modal` and `Dialog` (named by the visible header through `aria-labelledby`, with no `aria-label`) around `<nav aria-label="Main">`. The menu button has `aria-expanded` and switches its label between “Open menu” and “Close menu” (`openMenuLabel`, `closeMenuLabel`). Focus goes to the first link and stays inside; Esc, the menu button and choosing a link close it, and focus returns to the menu button. The page behind is inert and doesn’t scroll. The bar stays usable above it, so it is marked as a top layer for React Aria. The menu closes when the viewport reaches lg.',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<NavBarProps>;

// The slot controls hold the name of a preset; the story turns it into the real content.
function Example({ children, actions, utilities, menuSelectedKey, ...args }: NavBarProps) {
  const [current, setCurrent] = useState(menuSelectedKey ?? 'Work');
  useEffect(() => setCurrent(menuSelectedKey ?? 'Work'), [menuSelectedKey]);
  const [language, setLanguage] = useState('en');
  const linkSet = String(children) === 'two links' ? links.slice(0, 2) : links;
  const noLinks = String(children) === 'none';
  const shown = noLinks ? [] : linkSet;
  const none = String(actions) === 'none';
  const two = String(actions) === 'two buttons';
  return (
    <NavBar
      {...args}
      logo={<Logo size="lg" />}
      languageLabel={language.toUpperCase()}
      languageMenu={
        <Menu aria-label="Language" selectionMode="single" selectedKeys={[language]}>
          <MenuItem id="en" label="English" onAction={() => setLanguage('en')} />
          <MenuItem id="pt" label="Português" onAction={() => setLanguage('pt')} />
        </Menu>
      }
      utilities={String(utilities) === 'none' ? undefined : <ToolbarThemeButton />}
      actions={
        none ? undefined : two ? (
          <>
            <Button label="Resume" variant="secondary" />
            <Button label="Contact me" />
          </>
        ) : (
          <Button label="Contact me" />
        )
      }
      compactActions={<ToolbarThemeButton />}
      menuSelectedKey={current}
      menuActions={none ? undefined : <Button label="Contact me" size="lg" />}
      menu={shown.map((link) => (
        <MenuItem
          key={link}
          id={link}
          label={link}
          href={`#${link.toLowerCase()}`}
          onAction={() => setCurrent(link)}
        />
      ))}
      menuLanguage={
        <MenuItem
          id="language"
          label="Português"
          iconBefore={Globe}
          iconAfter={ArrowLeftRight}
          href="#pt"
          hrefLang="pt"
        />
      }
    >
      {shown.map((link) => (
        <NavBarItem
          key={link}
          href={`#${link.toLowerCase()}`}
          label={link}
          isSelected={link === current}
          onPress={() => setCurrent(link)}
        />
      ))}
    </NavBar>
  );
}

export const Playground: Story = {
  render: (args) => <Example {...args} />,
};

// Figma's `menuOpen`: the menu button shows x and NavBarMenu fills the screen below the bar. The
// story opens it by default; the bar, the links and Esc work as on a page.
export const MenuOpenPhone: Story = {
  name: 'Menu open · phone',
  tags: ['!autodocs'],
  globals: { viewport: { value: 'phone', isRotated: false } },
  render: (args) => <Example {...args} defaultMenuOpen />,
};

export const MenuOpenTablet: Story = {
  name: 'Menu open · tablet',
  tags: ['!autodocs'],
  globals: { viewport: { value: 'md', isRotated: false } },
  render: (args) => <Example {...args} defaultMenuOpen />,
};

// showDivider off: the vertical Divider between the utilities and the main Button is hidden.
export const WithoutDivider: Story = {
  tags: ['!autodocs'],
  args: { showDivider: false },
  render: (args) => <Example {...args} />,
};

export const Scrolled: Story = {
  tags: ['!autodocs'],
  render: (args) => <Example {...args} isScrolled />,
};
