import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-aria-components';

export interface NavBarProps {
  /** The Logo. It sits inside a link to `logoHref`, named by `homeLabel`. */
  logo: ReactNode;
  /** Where the Logo link goes. */
  logoHref?: string;
  /** The Logo link's accessible name. */
  homeLabel?: string;
  /** The NavBarItems, shown from lg (1024px). The NavBar wraps them in a row with a `space-2` gap. */
  children?: ReactNode;
  /** Shown from lg: for example the language Button, the theme IconButton, a vertical Divider and the main Button. */
  actions?: ReactNode;
  /** Shown below lg: for example the theme IconButton and the menu IconButton, which opens a BottomSheet. */
  compactActions?: ReactNode;
  /** The “Skip to content” link, first in the page. */
  skipLabel?: string;
  skipHref?: string;
  /** The nav's accessible name. */
  navLabel?: string;
  /**
   * Adds the 1px bottom line. By default it follows the scroll position: on as soon as the page has
   * scrolled. Set it to force the line, as the docs do.
   */
  isScrolled?: boolean;
}

// Surface/Blur Strong with the bar blur, 56px tall (h-14) and 64px (h-16) from lg, above the page
// (z-sticky) and sticky at the top. The bottom line is drawn by ::after so it never moves anything.
const header =
  'sticky top-0 z-sticky flex h-14 w-full items-center bg-blur-strong blur-bar lg:h-16 ' +
  'after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:border-b ' +
  'after:border-transparent data-scrolled:after:border-neutral-subtle';

// The page margin: space-4 on phones and space-8 from md, the same as the page content, so the logo
// lines up with it. A space-8 gap from lg between the logo, the links and the actions.
const container =
  'mx-auto flex w-full max-w-page items-center justify-between gap-3 px-4 md:px-8 lg:justify-start lg:gap-8';

const skip =
  'sr-only outline-none focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-sticky ' +
  'focus:rounded-sm focus:bg-base focus:px-3 focus:py-2 focus:body-sm-semibold ' +
  'focus:text-neutral-default focus-visible:focus-ring-edge';

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 0);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return scrolled;
}

/**
 * The site's top bar: logo, main links and actions. It stays at the top of the page. One component:
 * from lg it shows the links and `actions`; below lg it shows `compactActions`.
 */
export function NavBar({
  logo,
  logoHref = '/',
  homeLabel = 'Home',
  children,
  actions,
  compactActions,
  skipLabel = 'Skip to content',
  skipHref = '#main',
  navLabel = 'Main',
  isScrolled,
}: NavBarProps) {
  const scrolled = useScrolled();
  const showLine = isScrolled ?? scrolled;
  return (
    <header className={header} data-scrolled={showLine || undefined}>
      <a href={skipHref} className={skip}>
        {skipLabel}
      </a>
      <nav aria-label={navLabel} className={container}>
        <Link
          href={logoHref}
          aria-label={homeLabel}
          className="inline-flex shrink-0 rounded-xs outline-none data-focus-visible:focus-ring-edge"
        >
          {logo}
        </Link>
        <div className="hidden grow items-center gap-2 lg:flex">{children}</div>
        {actions && <div className="hidden items-center gap-3 lg:flex">{actions}</div>}
        {compactActions && (
          <div className="flex items-center gap-2 lg:hidden">{compactActions}</div>
        )}
      </nav>
    </header>
  );
}
