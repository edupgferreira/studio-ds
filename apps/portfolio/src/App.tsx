import {
  Button,
  Logo,
  Menu,
  MenuItem,
  NavBar,
  NavBarItem,
  ThemeButton,
  useCurrentSection,
} from '@studio/ui';
import { useEffect, useState } from 'react';
import { Hero } from './components/Hero';
import { HeroBackground } from './components/HeroBackground';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Experience } from './components/Experience';
import { Footer } from './components/Footer';
import { Work } from './components/Work';

// The links in the Figma frame, in page order: each has a section with the same id in lower case.
// Contact is the last section, above the Footer.
const LINKS = ['Work', 'Experience', 'About', 'Contact'];
const sectionId = (link: string) => link.toLowerCase();
const SECTIONS = LINKS.map(sectionId);
const href = (link: string) => `#${sectionId(link)}`;

// On the home page the Logo scrolls back to the very top: browsers read "#top" as that, with no
// script. A page added later links its Logo to "/" instead, which opens Home at its top.
const LOGO_HREF = '#top';

export function App() {
  const [isMenuOpen, setMenuOpen] = useState(false);
  // Nothing at the top of the page, then the section in view.
  const section = useCurrentSection(SECTIONS);
  const selected = LINKS.find((link) => sectionId(link) === section);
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
        menuSelectedKey={selected}
        menuActions={<Button label="Resume" size="lg" />}
      >
        {LINKS.map((link) => (
          <NavBarItem key={link} href={href(link)} label={link} isSelected={link === selected} />
        ))}
      </NavBar>
      {/* Figma: "Portfolio / Home" (node 9:186). Pulled up under the bar, so the glow shows through
          it at rest. */}
      <div className="relative -mt-14 lg:-mt-16">
        <HeroBackground />
        {/* The outer space makes up for the bar the page is pulled under. */}
        <div className="max-w-page relative mx-auto px-4 pt-14 md:px-8 lg:pt-16">
          {/* Figma: "Container Page". */}
          <main id="main" className="flex flex-col gap-12 py-12">
            <Hero />
            <Work />
            <Experience />
            <About />
            <Contact />
          </main>
        </div>
      </div>
      <Footer />
    </>
  );
}
