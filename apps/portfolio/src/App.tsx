import { Button, Logo, Menu, MenuItem, NavBar, NavBarItem, ThemeButton } from '@studio/ui';

// The links in the Figma frames. Their sections aren't built yet.
const LINKS = ['Work', 'Experience', 'About', 'Contact'];
const href = (link: string) => `#${link.toLowerCase()}`;

export function App() {
  return (
    <>
      <NavBar
        size="md"
        logo={<Logo size="lg" />}
        logoHref="/"
        // English is the only language so far.
        languageLabel="EN"
        languageMenu={
          <Menu aria-label="Language" selectionMode="single" selectedKeys={['en']}>
            <MenuItem id="en" label="English" />
          </Menu>
        }
        utilities={<ThemeButton />}
        compactActions={<ThemeButton />}
        // The Resume Button has nothing to open yet.
        actions={<Button label="Resume" />}
        showDivider={false}
        menu={LINKS.map((link) => (
          <MenuItem key={link} id={link} label={link} href={href(link)} />
        ))}
        menuActions={<Button label="Resume" size="lg" />}
      >
        {LINKS.map((link) => (
          <NavBarItem key={link} href={href(link)} label={link} />
        ))}
      </NavBar>
      <main id="main" />
    </>
  );
}
