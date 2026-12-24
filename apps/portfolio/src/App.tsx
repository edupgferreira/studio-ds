import { Button, Logo, Menu, MenuItem, NavBar, NavBarItem, ThemeButton } from '@studio/ui';
import { Hero } from './components/Hero';
import { HeroBackground } from './components/HeroBackground';
import { Work } from './components/Work';

// The links in the Figma frame. Only Work has a section so far.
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
      <main id="main">
        {/* Figma: "Portfolio / Home" (node 9:186). Pulled up under the bar, so the glow shows through
            it at rest. */}
        <div className="relative -mt-14 min-h-dvh pb-16 lg:-mt-16">
          <HeroBackground />
          {/* The outer space makes up for the bar the page is pulled under. */}
          <div className="max-w-page relative mx-auto px-4 pt-14 md:px-8 lg:pt-16">
            {/* Figma: "Container Page". */}
            <div className="flex flex-col gap-8 pt-6 lg:pt-16">
              <Hero />
              <Work />
            </div>
          </div>
        </div>
        {/* Temporary: two empty screens for testing scroll, until the next sections are built. They
            sit outside the glow's area, so the glow keeps its size. */}
        <div aria-hidden="true">
          <div className="min-h-dvh" />
          <div className="min-h-dvh" />
        </div>
      </main>
    </>
  );
}
