import { useEffect, useState, type ReactNode } from 'react';
import { DialogTrigger, Link, MenuTrigger, type Key } from 'react-aria-components';
import { BarSizeContext, type BarSize } from '../../utils/barSize';
import { useFromLg } from '../../utils/useFromLg';
import { Divider } from '../Divider';
import { IconButton } from '../IconButton';
import { LanguageButton } from './LanguageButton';
import { MenuIcon } from './MenuIcon';
import { NavBarMenu } from './NavBarMenu';

export interface NavBarProps {
  /** The Logo. It sits inside a link to `logoHref`, named by `homeLabel`. */
  logo: ReactNode;
  /** Where the Logo link goes. */
  logoHref?: string;
  /** The Logo link's accessible name. */
  homeLabel?: string;
  /** The NavBarItems, shown from lg (1024px). The NavBar wraps them in a row with a `space-2` gap. */
  children?: ReactNode;
  /**
   * The control size from lg: `sm` (default) is 32px (NavBarItem sm, Button sm, IconButton sm),
   * `md` is 40px (all md). The NavBar passes it down, so the NavBarItems, the LanguageButton and
   * the Buttons and IconButtons in `utilities` and `actions` share one height without repeating
   * it; a `size` set on a child wins. The bar stays 64px tall and the Divider 32px. Below lg
   * nothing reads it: `compactActions` and the menu button stay md.
   */
  size?: BarSize;
  /**
   * The Utilities group, from lg. The language code on the language Button (“EN”). With
   * `languageMenu`, the NavBar renders its own LanguageButton: a tertiary Button at the bar's size
   * with a globe and chevron-down, which opens the Menu. Its side padding matches the NavBarItems'
   * (px-2 at sm, px-3 at md) instead of Button's: an exception that belongs to the NavBar.
   *
   * Figma's `showUtilities`, `showButtons`, `showSecondaryButton` and `showTertiaryButton` are
   * design only: a group shows when its content is passed, and is left out when it isn't.
   */
  languageLabel?: string;
  /** The language Menu the LanguageButton opens, for example a `Menu` of `MenuItem`s. */
  languageMenu?: ReactNode;
  /**
   * Shown from lg after the language Button, `space-2` apart: for example the theme IconButton
   * (square, shape default, at the bar's size).
   */
  utilities?: ReactNode;
  /**
   * The Buttons group, from lg: one to three Buttons (Figma's tertiary, secondary and primary),
   * which the NavBar lays out in a row (`flex items-center gap-2`) in the order given, the primary
   * last. They take the bar's size. With a Divider they form one group (`gap-3`), as in Figma's
   * ButtonGroup. Leave it out to hide the group.
   */
  actions?: ReactNode;
  /**
   * Shows the vertical Divider (32px tall) at the start of the Buttons group. It renders only when
   * the Utilities (`languageLabel` or `utilities`) and `actions` both have content.
   */
  showDivider?: boolean;
  /** Shown below lg, before the menu button: for example the theme IconButton. */
  compactActions?: ReactNode;
  /**
   * Below lg the menu button opens NavBarMenu, a full-page menu below the bar. These are its
   * links (MenuItems, lg) under the `menuTitle` header, `space-2` apart, then a Divider and the
   * language link (`menuLanguage`). Without links there is no menu button.
   */
  menu?: ReactNode;
  /** The language link in NavBarMenu: a MenuItem with `hrefLang`, after a Divider, in its own section. */
  menuLanguage?: ReactNode;
  /** The visible header over the links in NavBarMenu. It also names the menu's Dialog. */
  menuTitle?: string;
  /** The name of the language section in NavBarMenu, for screen readers. Default “Language”. */
  menuLanguageLabel?: string;
  /** The id of the current page's or section's MenuItem in `menu`: it is checked. Leave it out when there is none. */
  menuSelectedKey?: Key;
  /** The main action in NavBarMenu: a primary lg Button, at full width, under the language link. */
  menuActions?: ReactNode;
  /** Whether the menu is open: Figma's `menuOpen`. The bar then shows x in place of the menu icon. */
  isMenuOpen?: boolean;
  defaultMenuOpen?: boolean;
  onMenuOpenChange?: (isOpen: boolean) => void;
  /** The menu button's label while the menu is closed and open. */
  openMenuLabel?: string;
  closeMenuLabel?: string;
  /** The “Skip to content” link, first in the page. */
  skipLabel?: string;
  skipHref?: string;
  /** The nav's accessible name. */
  navLabel?: string;
  /**
   * Figma's `scrolled`: the dense fill (Surface/Blur Strong) and the 1px bottom line. By default it
   * follows the scroll position: on as soon as the page has scrolled. Set it to force both on or
   * off, as the docs do. An open menu has the dense fill either way.
   */
  isScrolled?: boolean;
}

// 56px tall (h-14) and 64px (h-16) from lg, above the page (z-sticky) and sticky at the top, with
// the bar blur. At rest the fill is Surface/Blur Subtlest (8%), so the page shows through; once
// scrolled, or while the menu is open, it is Surface/Blur Strong (88%), so the links stay readable.
// The bottom line, only when scrolled, is drawn by ::after so it never moves anything. The fill and
// the line fade at duration-moderate, gentler than a hover: the whole bar changes (decision 092).
const header =
  'sticky top-0 z-sticky flex h-14 w-full items-center bg-blur-subtlest blur-bar lg:h-16 ' +
  'hover-fade duration-moderate after:hover-fade after:duration-moderate ' +
  'data-scrolled:bg-blur-strong data-menu-open:bg-blur-strong ' +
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
  size = 'sm',
  languageLabel,
  languageMenu,
  utilities,
  actions,
  showDivider = true,
  compactActions,
  menu,
  menuLanguage,
  menuTitle,
  menuLanguageLabel,
  menuSelectedKey,
  menuActions,
  isMenuOpen,
  defaultMenuOpen = false,
  onMenuOpenChange,
  openMenuLabel = 'Open menu',
  closeMenuLabel = 'Close menu',
  skipLabel = 'Skip to content',
  skipHref = '#main',
  navLabel = 'Main',
  isScrolled,
}: NavBarProps) {
  const scrolled = useScrolled();
  const isDense = isScrolled ?? scrolled;
  const [innerOpen, setInnerOpen] = useState(defaultMenuOpen);
  const fromLg = useFromLg();
  // How the menu button was pressed decides where focus lands in the menu.
  const [isKeyboardOpen, setKeyboardOpen] = useState(false);
  const open = !fromLg && (isMenuOpen ?? innerOpen);
  const setOpen = (next: boolean) => {
    setInnerOpen(next);
    onMenuOpenChange?.(next);
  };
  // The menu closes when the viewport reaches lg.
  useEffect(() => {
    if (fromLg && (isMenuOpen ?? innerOpen)) setOpen(false);
  }, [fromLg]);
  return (
    // While the menu is open the bar stays visible and clickable above it: React Aria leaves
    // elements marked as top layer alone when it hides the page behind a modal.
    <header
      className={header}
      data-scrolled={isDense || undefined}
      data-menu-open={open || undefined}
      data-react-aria-top-layer={open || undefined}
    >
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
        {/* From lg the bar's size is handed down; below lg nothing reads it. */}
        <BarSizeContext.Provider value={size}>
          <div className="hidden grow items-center gap-2 lg:flex">{children}</div>
          {(languageLabel || utilities || actions) && (
            <div className="hidden items-center gap-3 lg:flex">
              {(languageLabel || utilities) && (
                <div className="flex items-center gap-2">
                  {languageLabel && (
                    <MenuTrigger>
                      <LanguageButton label={languageLabel} />
                      {languageMenu}
                    </MenuTrigger>
                  )}
                  {utilities}
                </div>
              )}
              {actions && (
                // Figma's ButtonGroup: the Divider and the Buttons, space-3 apart.
                <div className="flex items-center gap-3">
                  {showDivider && (languageLabel || utilities) && (
                    <div className="h-8">
                      <Divider orientation="vertical" decorative />
                    </div>
                  )}
                  <div className="flex items-center gap-2">{actions}</div>
                </div>
              )}
            </div>
          )}
        </BarSizeContext.Provider>
        {(compactActions || menu) && (
          <div className="flex items-center gap-2 lg:hidden">
            {compactActions}
            {menu && (
              <DialogTrigger isOpen={open} onOpenChange={setOpen}>
                <IconButton
                  icon={MenuIcon}
                  label={open ? closeMenuLabel : openMenuLabel}
                  variant="tertiary"
                  // A screen reader's press is "virtual": it gets a link to start from too.
                  onPress={(event) =>
                    setKeyboardOpen(
                      event.pointerType === 'keyboard' || event.pointerType === 'virtual',
                    )
                  }
                />
                <NavBarMenu
                  isOpen={open}
                  onOpenChange={setOpen}
                  isKeyboardOpen={isKeyboardOpen}
                  title={menuTitle}
                  language={menuLanguage}
                  languageLabel={menuLanguageLabel}
                  selectedKey={menuSelectedKey}
                  actions={menuActions}
                >
                  {menu}
                </NavBarMenu>
              </DialogTrigger>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
