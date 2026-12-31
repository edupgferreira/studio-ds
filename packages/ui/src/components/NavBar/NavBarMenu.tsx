import { useContext, useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import {
  Dialog as AriaDialog,
  Menu as AriaMenu,
  MenuSection,
  MenuStateContext,
  Modal,
  ModalOverlay,
  type Key,
} from 'react-aria-components';
import { Divider } from '../Divider';
import { MenuSizeContext } from '../Menu/context';
import { MenuSectionHeader } from '../MenuSectionHeader';

export interface NavBarMenuProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** The links: MenuItems (lg), under the title. */
  children: ReactNode;
  /** The language link, a MenuItem after a Divider, in its own section. */
  language?: ReactNode;
  /** The visible header over the links. It also names the Dialog. */
  title?: string;
  /** The name of the language section, for screen readers. */
  languageLabel?: string;
  /** Opened with the keyboard: focus goes to the selected link, or the first one. */
  isKeyboardOpen: boolean;
  /** The id of the current page's or section's MenuItem. It is checked and gets `aria-current`. */
  selectedKey?: Key;
  /** The main action: a primary lg Button, at full width, under the language link. */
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

// How far a finger travels down before the menu closes: space-16, in pixels. A gesture has no token.
const SWIPE_DISTANCE = 64;
// How far before it counts as a drag rather than a tap that wobbled: space-2.
const DRAG_SLOP = 8;

// A motion token as the Web Animations API takes it. The build may write 300ms as .3s.
function token(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
function duration(name: string) {
  const value = token(name);
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
}

// The drag is an animation that stays paused and is wound to where the finger is. This is the length
// of its ruler, not a time anything takes.
const RULER = 1000;

// A swipe down closes the menu (decision 100): one finger, mostly downwards, starting with the menu
// scrolled to its top, so scrolling a long menu never closes it. The menu follows the finger, then
// slides the rest of the way out, or back if the swipe was too short. The movement is the Web
// Animations API's `translate`, so there is no inline style, and Reduce motion leaves it out. The
// menu button, Esc and the links still close the menu, so nothing depends on the gesture.
function SwipeDown({
  dialogRef,
  sheetRef,
  onSwipe,
}: {
  dialogRef: RefObject<HTMLElement | null>;
  /** What moves: the whole menu below the bar, so the page shows behind it. */
  sheetRef: RefObject<HTMLDivElement | null>;
  onSwipe: () => void;
}) {
  const close = useRef(onSwipe);
  useEffect(() => {
    close.current = onSwipe;
  });
  useEffect(() => {
    const dialog = dialogRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !sheet) return;
    let start: { x: number; y: number } | null = null;
    let drag: Animation | null = null;
    // Where the sheet has been dragged to, in pixels.
    let offset = 0;
    let settling = false;
    // The finger's press on a link or a button, until the drag takes it over.
    let press: PointerEvent | null = null;
    const onPress = (event: PointerEvent) => {
      press = event;
    };
    // The menu moves with the finger, so it lifts over the link it started on. Cancelling the
    // press keeps that from choosing it.
    const cancelPress = () => {
      press?.target?.dispatchEvent(
        new PointerEvent('pointercancel', {
          bubbles: true,
          pointerId: press.pointerId,
          pointerType: press.pointerType,
        }),
      );
      press = null;
    };
    const travel = (touch: Touch) => ({
      x: Math.abs(touch.clientX - start!.x),
      y: touch.clientY - start!.y,
    });
    const follow = (y: number) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!drag) {
        drag = sheet.animate([{ translate: '0 0' }, { translate: '0 100%' }], {
          duration: RULER,
          fill: 'both',
        });
        drag.pause();
      }
      offset = Math.min(Math.max(y, 0), sheet.offsetHeight);
      // Just short of the end, where a paused animation would count as finished.
      drag.currentTime = Math.min(offset / sheet.offsetHeight, 0.999) * RULER;
    };
    // From where the finger left it: out of sight, or back into place.
    const settle = (leaving: boolean) => {
      start = null;
      if (!drag) {
        if (leaving) close.current();
        return;
      }
      settling = true;
      const release = sheet.animate(
        [{ translate: `0 ${offset}px` }, { translate: leaving ? '0 100%' : '0 0' }],
        {
          duration: duration(leaving ? '--duration-slow' : '--duration-moderate'),
          easing: token(leaving ? '--ease-enter' : '--ease-standard'),
          fill: 'forwards',
        },
      );
      drag.cancel();
      drag = null;
      release.onfinish = () => {
        settling = false;
        if (leaving) close.current();
        else release.cancel();
      };
    };
    const onStart = (event: TouchEvent) => {
      if (settling) return;
      // A second finger ends a drag.
      if (event.touches.length > 1) {
        if (start) settle(false);
        return;
      }
      const [touch] = event.touches;
      start = touch && dialog.scrollTop <= 0 ? { x: touch.clientX, y: touch.clientY } : null;
    };
    const onMove = (event: TouchEvent) => {
      const [touch] = event.touches;
      if (!start || !touch) return;
      const { x, y } = travel(touch);
      if (!drag && y <= x) return;
      // Keeps scrolling and the browser's own pull-to-refresh out of the gesture.
      if (event.cancelable) event.preventDefault();
      if (!drag && y < DRAG_SLOP) return;
      cancelPress();
      follow(y);
    };
    const onEnd = (event: TouchEvent) => {
      const [touch] = event.changedTouches;
      if (!start || !touch) return;
      const { x, y } = travel(touch);
      settle(y >= SWIPE_DISTANCE && y > x * 2);
    };
    const onCancel = () => {
      if (start) settle(false);
    };
    dialog.addEventListener('pointerdown', onPress, true);
    dialog.addEventListener('touchstart', onStart, { passive: true });
    dialog.addEventListener('touchmove', onMove, { passive: false });
    dialog.addEventListener('touchend', onEnd);
    dialog.addEventListener('touchcancel', onCancel);
    return () => {
      drag?.cancel();
      dialog.removeEventListener('pointerdown', onPress, true);
      dialog.removeEventListener('touchstart', onStart);
      dialog.removeEventListener('touchmove', onMove);
      dialog.removeEventListener('touchend', onEnd);
      dialog.removeEventListener('touchcancel', onCancel);
    };
  }, [dialogRef, sheetRef]);
  return null;
}

// The Layout margin at the sides (space-4, space-8 from md), space-6 at the top and space-8 at the
// bottom. It scrolls when the links are taller than the screen.
const dialog =
  'flex min-h-0 w-full flex-col overflow-y-auto overscroll-contain px-4 pt-6 pb-8 outline-none md:px-8';

// After a tap or click, focus goes to the menu itself, so no row looks highlighted. The arrow keys
// work from there. The state is marked focused first: otherwise React Aria moves on to an item.
function FocusMenu({ menuRef }: { menuRef: RefObject<HTMLDivElement | null> }) {
  const state = useContext(MenuStateContext);
  useEffect(() => {
    state?.selectionManager.setFocused(true);
    menuRef.current?.focus({ preventScroll: true });
    // Once, as the menu opens.
  }, []);
  return null;
}

/**
 * The full-page menu the NavBar's menu button opens below lg. Internal: the NavBar renders it, and
 * it is not exported from the package. React Aria's Modal and Dialog (named by the visible title) around a
 * `<nav aria-label="Main">`. React Aria keeps focus inside, makes the page behind inert and stops
 * it scrolling, and Esc closes it. Choosing a link closes it too, and so does a swipe down.
 */
export function NavBarMenu({
  isOpen,
  onOpenChange,
  children,
  language,
  title = 'Menu',
  languageLabel = 'Language',
  selectedKey,
  actions,
  isKeyboardOpen,
}: NavBarMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const fallbackId = useId();
  // React Aria doesn't pass aria-current to a MenuItem, so the checked link is marked here: the
  // current page or section, as in the bar.
  useEffect(() => {
    if (!isOpen) return;
    const mark = () => {
      // React Aria gives the section header its own id, so the Dialog is named by pointing at it.
      const header = menuRef.current?.querySelector('header');
      if (header?.id) dialogRef.current?.setAttribute('aria-labelledby', header.id);
      menuRef.current?.querySelectorAll<HTMLElement>('a[role^="menuitem"]').forEach((item) => {
        const isSection = item.getAttribute('href')?.includes('#');
        if (item.getAttribute('aria-checked') === 'true')
          item.setAttribute('aria-current', isSection ? 'location' : 'page');
        else item.removeAttribute('aria-current');
        // The language link: React Aria doesn't render hreflang, so it is set here, with lang.
        const language = item.dataset.hreflang;
        if (language) {
          item.setAttribute('hreflang', language);
          item.setAttribute('lang', language);
        }
      });
    };
    // The menu mounts after the overlay, so wait for it.
    const frame = requestAnimationFrame(mark);
    return () => cancelAnimationFrame(frame);
  }, [isOpen, selectedKey]);
  return (
    <ModalOverlay
      ref={overlayRef}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable={false}
      className={overlay}
    >
      <Modal className={`flex min-h-0 w-full outline-none ${slide}`}>
        <AriaDialog ref={dialogRef} aria-labelledby={fallbackId} className={dialog}>
          <nav aria-label="Main">
            <MenuSizeContext.Provider value="lg">
              <AriaMenu
                ref={menuRef}
                aria-label="Main"
                // With nothing selected, `true` would focus the menu itself: not what a keyboard wants.
                autoFocus={isKeyboardOpen ? (selectedKey === undefined ? 'first' : true) : false}
                selectionMode="single"
                disallowEmptySelection
                selectedKeys={selectedKey === undefined ? [] : [selectedKey]}
                onAction={() => onOpenChange(false)}
                className="flex flex-col gap-2 outline-none"
              >
                <MenuSection className="flex flex-col gap-2">
                  <MenuSectionHeader label={title} />
                  {children}
                </MenuSection>
                {!isKeyboardOpen && <FocusMenu menuRef={menuRef} />}
                {language && (
                  <>
                    <Divider />
                    <MenuSection aria-label={languageLabel} className="flex flex-col gap-2">
                      {language}
                    </MenuSection>
                  </>
                )}
              </AriaMenu>
            </MenuSizeContext.Provider>
          </nav>
          <SwipeDown
            dialogRef={dialogRef}
            sheetRef={overlayRef}
            onSwipe={() => onOpenChange(false)}
          />
          {actions && <div className="flex flex-col gap-3 pt-7 *:w-full">{actions}</div>}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
