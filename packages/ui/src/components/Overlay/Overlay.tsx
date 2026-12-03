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
// duration-moderate (ease-enter in, ease-exit out).
const overlay =
  'fixed inset-0 z-overlay flex bg-scrim transition-opacity duration-moderate data-entering:opacity-0 ' +
  'data-entering:ease-enter data-exiting:opacity-0 data-exiting:ease-exit';

const placements = {
  center: 'items-center justify-center p-6',
  bottom: 'items-end justify-center p-0',
} as const;

export function Overlay({ placement, modalClassName, children, ...props }: OverlayProps) {
  return (
    <ModalOverlay {...props} className={cx(overlay, placements[placement])}>
      <Modal className={cx('w-full outline-none', modalClassName)}>{children}</Modal>
    </ModalOverlay>
  );
}
