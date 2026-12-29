import { Button, Divider, Logo, Menu, MenuItem, NavBar, NavBarItem, ThemeButton } from '@studio/ui';
import { useEffect, useState } from 'react';
import { Hero } from './components/Hero';
import { HeroBackground } from './components/HeroBackground';
import { Intro } from './components/Intro';
import { Work } from './components/Work';

// The links in the Figma frame. Contact lands on the footer.
const LINKS = ['Work', 'Experience', 'About', 'Contact'];
const href = (link: string) => `#${link.toLowerCase()}`;

// On the home page the Logo scrolls back to the very top: browsers read "#top" as that, with no
// script. A page added later links its Logo to "/" instead, which opens Home at its top.
const LOGO_HREF = '#top';

export function App() {
  const [isMenuOpen, setMenuOpen] = useState(false);
  // The Logo stays usable above the open menu (below lg), so using it closes the menu too.
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if ((event.target as Element).closest(`a[href="${LOGO_HREF}"]`)) setMenuOpen(false);
    };
    document.addEventListener('click', close, true);
    return () => document.removeEventListener('click', close, true);
  }, []);

  return (
    <>
      <NavBar
        size="md"
        logo={<Logo size="lg" />}
        logoHref={LOGO_HREF}
        isMenuOpen={isMenuOpen}
        onMenuOpenChange={setMenuOpen}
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
      {/* Figma: "Portfolio / Home" (node 9:186). Pulled up under the bar, so the glow shows through
            it at rest. */}
      <div className="relative -mt-14 pb-16 lg:-mt-16">
        <HeroBackground />
        {/* The outer space makes up for the bar the page is pulled under. */}
        <div className="max-w-page relative mx-auto px-4 pt-14 md:px-8 lg:pt-16">
          {/* Figma: "Container Page", then the Footer. */}
          <div className="flex flex-col gap-16 pt-6 lg:pt-16">
            <main id="main" className="flex flex-col gap-16">
              <Hero />
              <Work />
              <Intro id="experience" title="Experience" spaceAfter>
                I lead a team of Human Interface designers behind Final Cut Pro, iMovie, and Apple
                Creator Studio, with earlier chapters at Meta, Pocket, Chegg, and Meebo. I pair
                craft people feel with impact the business can measure.
              </Intro>
              <Intro id="about" title="About" spaceBefore>
                Brief description of myself to colleagues and potential workers.
              </Intro>
            </main>
            <Divider decorative />
            <footer id="contact" className="flex flex-col gap-6 pb-12">
              <h2 className="display-sm-semibold">Footer</h2>
              <p className="body-md-regular text-neutral-subtle">
                Brief description of myself to colleagues and potential workers.
              </p>
            </footer>
          </div>
        </div>
      </div>
    </>
  );
}
