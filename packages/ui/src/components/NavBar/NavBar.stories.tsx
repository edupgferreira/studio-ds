import { useEffect, useState, type ComponentType } from 'react';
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

// Figma's showUtilities, showButtons, showSecondaryButton and showTertiaryButton are design only. In
// code a group shows when its content is passed, so the stories turn the four booleans into props.
type Args = NavBarProps & {
  showUtilities: boolean;
  showButtons: boolean;
  showSecondaryButton: boolean;
  showTertiaryButton: boolean;
};

const meta: Meta<Args> = {
  title: 'Components/NavBar',
  component: NavBar as ComponentType<Args>,
  tags: ['autodocs'],
  decorators: [ToolbarThemeProvider],
  args: {
    size: 'sm',
    showUtilities: true,
    showButtons: true,
    showDivider: true,
    showSecondaryButton: false,
    showTertiaryButton: false,
    logoHref: hrefArg('home'),
    homeLabel: 'Home',
    children: 'four links' as never,
    menuSelectedKey: 'Work',
    defaultMenuOpen: false,
    openMenuLabel: 'Open menu',
    closeMenuLabel: 'Close menu',
    skipLabel: 'Skip to content',
    skipHref: hrefArg('main'),
    navLabel: 'Main',
  },
  argTypes: {
    size: {
      control: 'select',
      options: ['sm', 'md'],
      description:
        'The control size from lg: sm (32px, default) or md (40px). It sets every NavBarItem, Button and IconButton in the bar, and the language Button, to one height. The bar stays 64px. Below lg nothing reads it.',
    },
    // Figma's groups. In code a group shows when its content is passed.
    showUtilities: {
      control: 'boolean',
      description:
        'Figma’s `showUtilities`, design only. Shows the Utilities group: the language Button and the theme IconButton from lg, and the theme IconButton below lg. In code, pass `languageLabel`, `languageMenu`, `utilities` and `compactActions`, or leave them out.',
    },
    showButtons: {
      control: 'boolean',
      description:
        'Figma’s `showButtons`, design only. Shows the Buttons group from lg: the Divider and the Buttons. In code, pass `actions` or leave it out. Below lg the main action lives in the menu.',
    },
    showDivider: {
      control: 'boolean',
      description:
        'Shows the vertical Divider (32px tall) at the start of the Buttons group, from lg. It only renders when the Utilities and the Buttons both have content.',
    },
    showSecondaryButton: {
      control: 'boolean',
      if: { arg: 'showButtons', truthy: true },
      description: 'Figma’s `showSecondaryButton`, design only. Adds a secondary “Resume” Button.',
    },
    showTertiaryButton: {
      control: 'boolean',
      if: { arg: 'showButtons', truthy: true },
      description: 'Figma’s `showTertiaryButton`, design only. Adds a tertiary “Blog” Button.',
    },
    isScrolled: {
      control: 'boolean',
      description:
        'Figma’s `scrolled`. By default it follows the scroll position; this forces it: the dense fill (`Surface/Blur Strong`) and the 1px bottom line, or neither when off.',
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
    actions: { control: false },
    utilities: { control: false },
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
          '**From lg (1024px):** 64px tall, full width, with a centred container (`container-page`, side padding the Layout margin, gap `space-8`) holding the Logo, the links (NavBarItems, `space-2` apart so their underline bars never touch; a link underlines on hover, with no fill) and the actions (gap `space-3`), in two groups. **Utilities** (`gap-2`): the tertiary language Button that opens a Menu (`languageLabel`, `languageMenu`) and the tertiary theme IconButton (`utilities`). **Buttons** (`gap-3`): a 32px vertical Divider the NavBar adds (`showDivider`, on by default) and one to three Buttons (`actions`), which the NavBar lays out in a row (`gap-2`) in the order given, the primary last: a tertiary “Blog”, a secondary “Resume” and a primary “Contact me” in these stories. The Divider only renders when both groups have content. Figma’s `showUtilities`, `showButtons`, `showSecondaryButton` and `showTertiaryButton` are design only: a group shows when its content is passed.',
          '',
          '**Size.** `size` (`sm` by default, or `md`) applies from lg and gives every control one height: `sm` is 32px (NavBarItem sm, Button sm, IconButton sm, `radius-sm`, 16px icons) and `md` is 40px (all md, `radius-md`, 20px icons; the NavBarItem chevron stays 16px). Labels are 14px semibold in both, the bar stays 64px and the Divider 32px. The NavBar passes `size` down by context to its NavBarItems, its language Button and the Buttons and IconButtons in `utilities` and `actions`, so nobody repeats it; a `size` set on a child wins. Below lg nothing reads it: the theme and menu IconButtons stay md (40px), as they are tapped. Every IconButton in the bar is `shape="default"` (square corners, not circles).',
          '',
          '**LanguageButton exception.** The language Button is a tertiary Button (globe, code, chevron-down) at the bar’s size, with the NavBarItems’ side padding (`px-2` at sm, `px-3` at md) instead of Button’s (`px-3` / `px-4`), so every item in the bar has the same side padding. This is a NavBar-only exception (decisions 045 and 082): Button stays closed, with no extra size or variant. The NavBar renders its own internal LanguageButton, built from React Aria’s Button and Button’s style map; height, radius, touch target and focus ring are Button’s.',
          '',
          '**Below lg:** 56px tall, with the Logo and two tertiary md IconButtons (40px, `radius-md`): the theme (`compactActions`) and the menu button, which shows when `menu` is given. The Buttons don’t show in the bar: the main action is in the menu’s `menuActions`.',
          '',
          '**NavBarMenu.** The menu button opens NavBarMenu, a full-page menu below the bar (not a BottomSheet: it has no handle, scrim or drag, and it replaces the page instead of sitting over it). It is an internal subcomponent the NavBar renders: `menu` holds its MenuItems (lg, the current page checked through `menuSelectedKey`), under a visible “Menu” MenuSectionHeader (`menuTitle`), then a Divider and the language link (`menuLanguage`, with `hrefLang`, a globe before and arrow-left-right after) in its own section, `space-2` apart; `menuActions` holds the main action, a primary lg Button at full width, `space-7` under the language link (not at the bottom of the screen). It fills the screen below the 56px bar on Surface/Base, with the Layout margin at the sides, `space-6` at the top and `space-8` at the bottom, in the overlay layer (`z-overlay`) with the bar above it and no scrim. It fades in at `duration-moderate` (`ease-enter`) and out at `duration-fast` (`ease-exit`), and the menu slides up from below with it (`motion-safe` only), so reduced motion keeps just the fade. For Figma’s `menuOpen` (`isMenuOpen`, or `defaultMenuOpen` to start open), the menu icon turns into x: opening, the top and bottom lines meet in the middle while the middle one fades, then they turn into the x, `duration-fast` each; closing, everything goes back in one `duration-fast` step. `ease-standard` throughout; with Reduce motion on, the icon changes at once.',
          '',
          '**Look.** Two fills, both with the bar blur (`blur-bar`). At rest (the top of the page, menu closed): `Surface/Blur Subtlest` (8%: white in Light, the page grey in Dark), so the page or hero background shows through up to the top edge. Once the page scrolls, or while the menu is open: `Surface/Blur Strong` (88%: white in Light, the page grey in Dark), so the links stay readable over any content. At 8% they can drop to about 1.2:1 over a case study cover; at 88% they stay above 5.5:1. The fill and the bottom line fade at `duration-moderate` (`ease-standard`). Scrolled also adds a 1px `Border/Neutral/Subtle` bottom line, drawn so it never moves anything; an open menu has no line. `isScrolled` forces the scrolled look, fill and line; by default it follows the scroll position. Under `prefers-reduced-transparency: reduce` there is no blur, the dense fill becomes `Surface/Base` and the bar at rest keeps its faint fill (the tokens handle it, nothing is written per component).',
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
type Story = StoryObj<Args>;

// The slot controls hold the name of a preset; the story turns it into the real content.
function Example({
  children,
  menuSelectedKey,
  showUtilities,
  showButtons,
  showSecondaryButton,
  showTertiaryButton,
  ...args
}: Args) {
  const [current, setCurrent] = useState(menuSelectedKey ?? 'Work');
  useEffect(() => setCurrent(menuSelectedKey ?? 'Work'), [menuSelectedKey]);
  const [language, setLanguage] = useState('en');
  const linkSet = String(children) === 'two links' ? links.slice(0, 2) : links;
  const noLinks = String(children) === 'none';
  const shown = noLinks ? [] : linkSet;
  return (
    <NavBar
      {...args}
      logo={<Logo size="lg" />}
      languageLabel={showUtilities ? language.toUpperCase() : undefined}
      languageMenu={
        showUtilities ? (
          <Menu aria-label="Language" selectionMode="single" selectedKeys={[language]}>
            <MenuItem id="en" label="English" onAction={() => setLanguage('en')} />
            <MenuItem id="pt" label="Português" onAction={() => setLanguage('pt')} />
          </Menu>
        ) : undefined
      }
      utilities={showUtilities ? <ToolbarThemeButton /> : undefined}
      actions={
        showButtons ? (
          <>
            {showTertiaryButton && <Button label="Blog" variant="tertiary" />}
            {showSecondaryButton && <Button label="Resume" variant="secondary" />}
            <Button label="Contact me" />
          </>
        ) : undefined
      }
      compactActions={showUtilities ? <ToolbarThemeButton /> : undefined}
      menuSelectedKey={current}
      menuActions={showButtons ? <Button label="Contact me" size="lg" /> : undefined}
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

// The default: size sm (32px controls) with Utilities and one primary Button.
export const Playground: Story = {
  render: (args) => <Example {...args} />,
};

// size md: NavBarItem, language Button, theme IconButton and Button are all 40px.
export const SizeMd: Story = {
  name: 'Size md',
  tags: ['!autodocs'],
  args: { size: 'md' },
  render: (args) => <Example {...args} />,
};

// Tertiary, secondary and primary, in that order: the primary is always last.
export const ThreeButtons: Story = {
  tags: ['!autodocs'],
  args: { showSecondaryButton: true, showTertiaryButton: true },
  render: (args) => <Example {...args} />,
};

// No Utilities group: the Divider has nothing to separate, so it isn't drawn.
export const ButtonsOnly: Story = {
  name: 'Buttons only (no utilities)',
  tags: ['!autodocs'],
  args: { showUtilities: false },
  render: (args) => <Example {...args} />,
};

// No Buttons group: the language Button and the theme IconButton only, with no Divider.
export const UtilitiesOnly: Story = {
  name: 'Utilities only',
  tags: ['!autodocs'],
  args: { showButtons: false },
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
