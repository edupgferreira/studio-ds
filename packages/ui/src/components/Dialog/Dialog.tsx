import { useId, type ReactNode } from 'react';
import { Dialog as AriaDialog, Heading } from 'react-aria-components';
import { cx } from '../../utils/cx';
import { useBelowMd } from '../../utils/useBelowMd';
import { BottomSheet } from '../BottomSheet/BottomSheet';
import { CloseButton } from '../CloseButton';
import { Overlay, type OverlayProps } from '../Overlay/Overlay';

export interface DialogProps extends Pick<
  OverlayProps,
  'isOpen' | 'defaultOpen' | 'onOpenChange' | 'isDismissable'
> {
  /** sm is container-sm (400px), md container-md (560px), lg container-lg (720px). */
  size?: 'sm' | 'md' | 'lg';
  /** Names the dialog (it labels it for screen readers). */
  title: string;
  /** Hides the CloseButton. Figma's `showClose`, turned round. Keep another way to close it. */
  hideClose?: boolean;
  /** Up to three Buttons, right-aligned: tertiary, secondary, then the main action (danger when destructive). */
  actions?: ReactNode;
  /** The body: a description in `Text/Neutral/Subtle`, plus any form, card or list. */
  children?: ReactNode;
  /** `alertdialog` for destructive confirmations. It can't be dismissed by tapping the scrim. */
  role?: 'dialog' | 'alertdialog';
}

const widths = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
} as const;

// Surface/Overlay, a 1px Border/Neutral/Subtle line drawn inside by ::before, radius-lg, the large
// shadow, and space-6 padding and gap.
const panel =
  'relative flex w-full flex-col gap-6 rounded-lg bg-overlay p-6 shadow-lg outline-none ' +
  'before:pointer-events-none before:absolute before:inset-0 before:rounded-lg ' +
  'before:border before:border-neutral-subtle';

/**
 * The Dialog's surface without the overlay, so the docs can show it on the page.
 * @internal
 */
export function DialogPanel({
  title,
  hideClose = false,
  actions,
  children,
  role = 'dialog',
}: Pick<DialogProps, 'title' | 'hideClose' | 'actions' | 'children' | 'role'>) {
  const bodyId = useId();
  return (
    <AriaDialog role={role} aria-describedby={children ? bodyId : undefined} className={panel}>
      {({ close }) => (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex items-start gap-4">
              <Heading slot="title" className="grow heading-lg-semibold text-neutral-default">
                {title}
              </Heading>
              {!hideClose && <CloseButton size="md" label="Close" onPress={close} />}
            </div>
            {children && (
              <div id={bodyId} className="flex flex-col gap-4 body-md-regular text-neutral-subtle">
                {children}
              </div>
            )}
          </div>
          {actions && <div className="flex items-center justify-end gap-3">{actions}</div>}
        </>
      )}
    </AriaDialog>
  );
}

/**
 * Asks for attention or a decision on top of the page. Modal: the page behind it is dimmed and
 * inert. Put it inside React Aria's `DialogTrigger`, after the trigger. Below md (768px) the same
 * content opens as a BottomSheet.
 */
export function Dialog({ size = 'md', isDismissable, role = 'dialog', ...props }: DialogProps) {
  const isPhone = useBelowMd();
  const { title, hideClose, actions, children, ...overlay } = props;
  const dismissable = isDismissable ?? role !== 'alertdialog';
  if (isPhone) {
    return (
      <BottomSheet
        {...overlay}
        variant="dialog"
        title={title}
        hideClose={hideClose}
        actions={actions}
        isDismissable={dismissable}
        role={role}
      >
        {children}
      </BottomSheet>
    );
  }
  return (
    <Overlay
      {...overlay}
      placement="center"
      isDismissable={dismissable}
      modalClassName={cx(widths[size])}
    >
      <DialogPanel title={title} hideClose={hideClose} actions={actions} role={role}>
        {children}
      </DialogPanel>
    </Overlay>
  );
}
