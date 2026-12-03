import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Menu as MenuIcon, Moon } from 'lucide-react';
import { DialogTrigger } from 'react-aria-components';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { Logo } from '../Logo';
import { Menu } from '../Menu';
import { MenuItem } from '../MenuItem';
import { NavBarItem } from '../NavBarItem';
import { NavBar, type NavBarProps } from './NavBar';

const links = ['Work', 'About', 'Experiments', 'Design system'];

const meta: Meta<NavBarProps> = {
  title: 'Components/NavBar',
  component: NavBar,
  tags: ['autodocs'],
  args: { isScrolled: false, logoHref: '/', homeLabel: 'Home' },
  argTypes: {
    isScrolled: {
      control: 'boolean',
      description:
        'Figma’s `scrolled`. By default it follows the scroll position; this forces the 1px bottom line.',
    },
    logoHref: { control: 'text' },
    homeLabel: { control: 'text' },
    logo: { table: { disable: true } },
    children: { table: { disable: true } },
    languageLabel: { table: { disable: true } },
    languageMenu: { table: { disable: true } },
    utilities: { table: { disable: true } },
    actions: { table: { disable: true } },
    compactActions: { table: { disable: true } },
    skipLabel: { table: { disable: true } },
    skipHref: { table: { disable: true } },
    navLabel: { table: { disable: true } },
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'The site’s top bar: logo, main links and actions. It stays at the top of the page (sticky).',
          '',
          '**From lg (1024px):** 64px tall, full width, with a centred container (`container-page`, side padding the Layout margin, gap `space-8`) holding the Logo, the links (NavBarItems, `space-2` apart so hover and selected fills never touch) and the actions (gap `space-3`): the language Button that opens a Menu (`languageLabel`, `languageMenu`), a tertiary theme IconButton (`utilities`), a 24px vertical Divider the NavBar adds, and a primary Button (`actions`).',
          '',
          '**LanguageButton exception.** The language Button is a tertiary md Button (globe, code, chevron-down) with 8px side padding (`px-2`) instead of Button’s `px-4`. This is a NavBar-only exception (decision 045): Button stays closed, with no extra size or variant. The NavBar renders its own internal LanguageButton, built from React Aria’s Button and Button’s style map; height (40px), radius, 48px touch target and focus ring are Button’s.',
          '',
          '**Below lg:** 56px tall, with the Logo and `compactActions`: two tertiary IconButtons, the theme and the menu. The menu opens a BottomSheet with the links and the language switch.',
          '',
          '**Look.** `Surface/Blur Strong` with the bar blur (`blur-bar`). `isScrolled` adds a 1px `Border/Neutral/Subtle` bottom line, drawn so it never moves anything; by default it follows the scroll position.',
          '',
          '**Code.** `<header>` with `<nav aria-label="Main">`. The current link has `aria-current="page"`, and a “Skip to content” link comes first (it shows on focus). The logo is a link named “Home”. The language Button opens a Menu whose items link to the translated page (`lang` and `hreflang`), each labelled in its own language. The theme IconButton’s label states the action (“Switch to dark theme”). The bar switches in CSS at lg (`h-14 lg:h-16`; links and actions from lg, `compactActions` below).',
        ].join('\n'),
      },
    },
  },
};

export default meta;
type Story = StoryObj<NavBarProps>;

function Example(args: NavBarProps) {
  const [current, setCurrent] = useState('Work');
  const [language, setLanguage] = useState('en');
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
      utilities={
        <IconButton icon={Moon} label="Switch to dark theme" variant="tertiary" shape="circle" />
      }
      actions={<Button label="Contact me" />}
      compactActions={
        <>
          <IconButton icon={Moon} label="Switch to dark theme" variant="tertiary" shape="circle" />
          <DialogTrigger>
            <IconButton icon={MenuIcon} label="Menu" variant="tertiary" shape="circle" />
            <BottomSheet variant="menu" title="Menu">
              {links.map((link) => (
                <MenuItem key={link} id={link} label={link} href={`#${link.toLowerCase()}`} />
              ))}
            </BottomSheet>
          </DialogTrigger>
        </>
      }
    >
      {links.map((link) => (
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

export const Scrolled: Story = {
  tags: ['!autodocs'],
  render: (args) => <Example {...args} isScrolled />,
};
