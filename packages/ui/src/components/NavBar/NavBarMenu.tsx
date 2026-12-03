import { useEffect, useRef, type ReactNode } from 'react';
import {
  Dialog as AriaDialog,
  Menu as AriaMenu,
  Modal,
  ModalOverlay,
  type Key,
} from 'react-aria-components';
import { MenuSizeContext } from '../Menu/context';

export interface NavBarMenuProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** MenuItems (lg), Dividers and the language link. */
  children: ReactNode;
  /** The id of the current page's MenuItem. It is checked and gets `aria-current`. */
  selectedKey?: Key;
  /** The main action: a primary lg Button, at full width, at the bottom. */
  actions?: ReactNode;
}

// Fills the screen below the 56px bar (top-14) on Surface/Base, in the overlay layer, with no
// scrim. It fades in at duration-moderate (ease-enter) and out at duration-fast (ease-exit), and
// the menu slides up from below with it (decision 049). Reduced motion keeps only the fade.
const overlay =
  'fixed inset-x-0 top-14 bottom-0 z-overlay flex overflow-hidden bg-base transition-opacity duration-moderate ' +
  'data-entering:opacity-0 data-entering:ease-enter data-exiting:opacity-0 ' +
  'data-exiting:duration-fast data-exiting:ease-exit';

const slide =
  'motion-safe:transition-transform motion-safe:duration-moderate motion-safe:ease-enter ' +
  'motion-safe:data-entering:translate-y-full motion-safe:data-exiting:translate-y-full ' +
  'motion-safe:data-exiting:duration-fast motion-safe:data-exiting:ease-exit';

// The Layout margin at the sides (space-4, space-8 from md), space-6 at the top and space-8 at the
// bottom. It scrolls when the links are taller than the screen.
const dialog = 'flex min-h-0 w-full flex-col overflow-y-auto px-4 pt-6 pb-8 outline-none md:px-8';

/**
 * The full-page menu the NavBar's menu button opens below lg. Internal: the NavBar renders it, and
 * it is not exported from the package. React Aria's Modal and Dialog (named “Menu”) around a
 * `<nav aria-label="Main">`. React Aria keeps focus inside, makes the page behind inert and stops
 * it scrolling, and Esc closes it. Choosing a link closes it too.
 */
export function NavBarMenu({
  isOpen,
  onOpenChange,
  children,
  selectedKey,
  actions,
}: NavBarMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  // React Aria doesn't pass aria-current to a MenuItem, so the checked link is marked here: the
  // current page, as in the bar.
  useEffect(() => {
    if (!isOpen) return;
    const mark = () =>
      menuRef.current?.querySelectorAll<HTMLElement>('a[role^="menuitem"]').forEach((item) => {
        if (item.getAttribute('aria-checked') === 'true') item.setAttribute('aria-current', 'page');
        else item.removeAttribute('aria-current');
        // The language link: React Aria doesn't render hreflang, so it is set here, with lang.
        const language = item.dataset.hreflang;
        if (language) {
          item.setAttribute('hreflang', language);
          item.setAttribute('lang', language);
        }
      });
    // The menu mounts after the overlay, so wait for it.
    const frame = requestAnimationFrame(mark);
    return () => cancelAnimationFrame(frame);
  }, [isOpen, selectedKey]);
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable={false}
      className={overlay}
    >
      <Modal className={`flex min-h-0 w-full outline-none ${slide}`}>
        <AriaDialog aria-label="Menu" className={dialog}>
          <nav aria-label="Main">
            <MenuSizeContext.Provider value="lg">
              <AriaMenu
                ref={menuRef}
                aria-label="Main"
                autoFocus="first"
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={selectedKey === undefined ? [] : [selectedKey]}
                onAction={() => onOpenChange(false)}
                className="flex flex-col gap-2 outline-none"
              >
                {children}
              </AriaMenu>
            </MenuSizeContext.Provider>
          </nav>
          {actions && <div className="mt-auto flex flex-col pt-6 *:w-full">{actions}</div>}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
