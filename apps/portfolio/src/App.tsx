import { Button, Logo, Menu, MenuItem, NavBar, NavBarItem, ThemeButton } from '@studio/ui';
import { Hero } from './components/Hero';
import { HeroBackground } from './components/HeroBackground';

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
      <main id="main">
        {/* Pulled up under the bar, so the glow shows through it at rest, as in the frames. */}
        <section className="relative -mt-14 min-h-dvh lg:-mt-16">
          <HeroBackground />
          {/* The outer space makes up for the bar the section is pulled under. */}
          <div className="max-w-page relative mx-auto px-4 pt-14 lg:px-8 lg:pt-16">
            <div className="pt-6 lg:pt-16">
              <Hero />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
