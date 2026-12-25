import { Button, Divider, Logo, Menu, MenuItem, NavBar, NavBarItem, ThemeButton } from '@studio/ui';
import { Hero } from './components/Hero';
import { HeroBackground } from './components/HeroBackground';
import { Intro } from './components/Intro';
import { Work } from './components/Work';

// The links in the Figma frame. Contact has no section yet: it lands below the divider.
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
        <div className="relative -mt-14 pb-16 lg:-mt-16">
          <HeroBackground />
          {/* The outer space makes up for the bar the page is pulled under. */}
          <div className="max-w-page relative mx-auto px-4 pt-14 md:px-8 lg:pt-16">
            {/* Figma: "Container Page". */}
            <div className="flex flex-col gap-10 pt-6 lg:pt-16">
              <Hero />
              <Work />
              <Intro id="experience" title="Experience">
                I lead a team of Human Interface designers behind Final Cut Pro, iMovie, and Apple
                Creator Studio, with earlier chapters at Meta, Pocket, Chegg, and Meebo. I pair
                craft people feel with impact the business can measure.
              </Intro>
              <div aria-hidden="true" className="scroll-space" />
              <Intro id="about" title="About">
                Brief description of myself to colleagues and potential workers.
              </Intro>
              <Divider decorative />
              <div id="contact" className="scroll-space" />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
