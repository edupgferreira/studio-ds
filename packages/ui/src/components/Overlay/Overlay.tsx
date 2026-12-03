import type { ReactNode } from 'react';
import { Modal, ModalOverlay, type ModalOverlayProps } from 'react-aria-components';
import { cx } from '../../utils/cx';

export interface OverlayProps extends Pick<
  ModalOverlayProps,
  'isOpen' | 'defaultOpen' | 'onOpenChange' | 'isDismissable'
> {
  /** center for a Dialog, bottom for a BottomSheet. */
  placement: 'center' | 'bottom';
  /** The classes of the Modal that holds the Dialog: its width, for example. */
  modalClassName?: string;
  children: ReactNode;
}

// ModalOverlay (Figma's Surface/Scrim layer), styled once for Dialog and BottomSheet, and not
// exported on its own. React Aria makes the page behind it inert while it is open. It fades at
// duration-moderate (ease-enter in, ease-exit out). The dim is Surface/Scrim with the light scrim blur
// (blur-scrim, 2px) on top. Only the opacity fades: the blur radius is never animated (decision 065).
// With prefers-reduced-transparency the blur is off and the dim stays.
const overlay =
  'fixed inset-0 z-overlay flex bg-scrim blur-scrim transition-opacity duration-moderate data-entering:opacity-0 ' +
  'data-entering:ease-enter data-exiting:opacity-0 data-exiting:ease-exit';

// A BottomSheet also slides: up from below the screen in, back down out. The overlay still fades.
// The movement is only for people without reduced motion; the fade stays either way.
const slide =
  'motion-safe:transition-transform motion-safe:duration-moderate motion-safe:ease-enter ' +
  'motion-safe:data-entering:translate-y-full motion-safe:data-exiting:translate-y-full ' +
  'motion-safe:data-exiting:duration-fast motion-safe:data-exiting:ease-exit';

const placements = {
  center: 'items-center justify-center p-6',
  bottom: 'items-end justify-center p-0',
} as const;

export function Overlay({ placement, modalClassName, children, ...props }: OverlayProps) {
  return (
    <ModalOverlay {...props} className={cx(overlay, placements[placement])}>
      <Modal className={cx('w-full outline-none', placement === 'bottom' && slide, modalClassName)}>
        {children}
      </Modal>
    </ModalOverlay>
  );
}
