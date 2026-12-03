import { useId, type ReactNode } from 'react';
import { Dialog as AriaDialog, Heading, Menu as AriaMenu, type Key } from 'react-aria-components';
import { cx } from '../../utils/cx';
import { CloseButton } from '../CloseButton';
import { MenuSizeContext } from '../Menu/context';
import { Overlay, type OverlayProps } from '../Overlay/Overlay';

export interface BottomSheetProps extends Pick<
  OverlayProps,
  'isOpen' | 'defaultOpen' | 'onOpenChange' | 'isDismissable'
> {
  /** menu holds MenuItem rows (lg); dialog holds a description, any form, card or list, and `actions`. */
  variant?: 'menu' | 'dialog';
  /** The header title. With `showHeader` off it still names the sheet for screen readers. */
  title: string;
  /** The handle is decorative: swiping down is only a shortcut. */
  showHandle?: boolean;
  /** Shows the header row (title and CloseButton). Off, the title still names the sheet for screen readers. */
  showHeader?: boolean;
  /** Hides the CloseButton. Figma's `showClose`, turned round. Keep another way to close it. */
  hideClose?: boolean;
  /** For `dialog`: full-width lg Buttons, stacked, the main action first (danger when destructive). */
  actions?: ReactNode;
  /** MenuItems for `menu`; the body for `dialog`. */
  children?: ReactNode;
  /** For `menu`: runs when an item is chosen. The sheet closes after it. */
  onAction?: (key: Key) => void;
  /** `alertdialog` for destructive confirmations. */
  role?: 'dialog' | 'alertdialog';
}

// Surface/Overlay, radius-xl on the top corners only, the large shadow, space-4 sides, space-8 at
// the bottom and a space-3 gap. The 1px line is drawn inside by ::before. The device safe area is
// not added yet. It scrolls inside the screen when it is tall.
const panel =
  'relative flex max-h-full w-full flex-col gap-3 overflow-y-auto rounded-t-xl bg-overlay ' +
  'px-4 pb-8 shadow-lg outline-none before:pointer-events-none before:absolute before:inset-0 ' +
  'before:rounded-t-xl before:border-x before:border-t before:border-neutral-subtle';

// The handle: 40 by 4 (space-10 by space-1), full radius, Border/Neutral/Default. Its area is 16px
// tall and always there, so the space above the header doesn't change when the handle is off.
const handle =
  'flex h-1 w-10 before:w-full before:rounded-full before:border-t-4 before:border-neutral-default';

/**
 * The sheet's surface without the overlay, so the docs can show it on the page.
 * @internal
 */
export function BottomSheetPanel({
  variant = 'dialog',
  title,
  showHandle = true,
  showHeader = true,
  hideClose = false,
  actions,
  children,
  onAction,
  role = 'dialog',
}: Omit<BottomSheetProps, 'isOpen' | 'defaultOpen' | 'onOpenChange' | 'isDismissable'>) {
  const bodyId = useId();
  return (
    <AriaDialog
      role={role}
      aria-label={showHeader ? undefined : title}
      aria-describedby={variant === 'dialog' && children ? bodyId : undefined}
      className={panel}
    >
      {({ close }) => (
        <>
          <div className="flex justify-center pt-2 pb-1" aria-hidden="true">
            <div className={cx(handle, !showHandle && 'opacity-0')} />
          </div>
          {showHeader && (
            <div className="flex items-start gap-4">
              <Heading slot="title" className="grow heading-lg-semibold text-neutral-default">
                {title}
              </Heading>
              {!hideClose && <CloseButton size="md" label="Close" onPress={close} />}
            </div>
          )}
          {variant === 'menu' ? (
            <MenuSizeContext.Provider value="lg">
              <AriaMenu
                aria-label={title}
                onAction={(key) => {
                  onAction?.(key);
                  close();
                }}
                className="flex flex-col outline-none"
              >
                {children}
              </AriaMenu>
            </MenuSizeContext.Provider>
          ) : (
            <>
              {children && (
                <div
                  id={bodyId}
                  className="flex flex-col gap-4 body-md-regular text-neutral-subtle"
                >
                  {children}
                </div>
              )}
              {actions && <div className="flex flex-col-reverse gap-3 *:w-full">{actions}</div>}
            </>
          )}
        </>
      )}
    </AriaDialog>
  );
}

/**
 * Slides up from the bottom of the screen for a menu of actions, or as the phone version of a
 * Dialog. Modal. Put it inside React Aria's `DialogTrigger`, after the trigger.
 */
export function BottomSheet({
  isOpen,
  defaultOpen,
  onOpenChange,
  isDismissable,
  role = 'dialog',
  ...props
}: BottomSheetProps) {
  return (
    <Overlay
      placement="bottom"
      isOpen={isOpen}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      isDismissable={isDismissable ?? role !== 'alertdialog'}
    >
      <BottomSheetPanel {...props} role={role} />
    </Overlay>
  );
}
