import { X } from 'lucide-react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cx } from '../../utils/cx';

export interface CloseButtonProps extends Omit<
  AriaButtonProps,
  'children' | 'className' | 'style' | 'render' | 'isPending' | 'aria-label'
> {
  /** sm is 24px: it clears a value in Input and Select. md is 32px: it closes a Dialog or BottomSheet. */
  size?: 'sm' | 'md';
  /** Names the action: "Clear" in a field, "Close" in a Dialog or BottomSheet. Required. */
  label: string;
}

// No fill at rest. Hover adds a Subtle Hover circle. The ring sits on the edge (a transparent control).
const base =
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-none hover-fade ' +
  'icon-neutral-subtle data-hovered:bg-neutral-subtle-hover data-hovered:icon-neutral-hover ' +
  'data-pressed:bg-neutral-subtle-hover data-pressed:icon-neutral-hover ' +
  'data-disabled:cursor-not-allowed data-disabled:icon-neutral-disabled ' +
  'data-focus-visible:focus-ring-edge';

const sizes = {
  sm: { box: 'size-6', icon: 'size-4' },
  md: { box: 'size-8', icon: 'size-5' },
} as const;

export function CloseButton({ size = 'sm', label, ...props }: CloseButtonProps) {
  return (
    <AriaButton {...props} type="button" aria-label={label} className={cx(base, sizes[size].box)}>
      <X aria-hidden="true" strokeWidth={2} className={sizes[size].icon} />
    </AriaButton>
  );
}
