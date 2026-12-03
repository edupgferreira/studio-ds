import { ChevronDown, Globe } from 'lucide-react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cx } from '../../utils/cx';
import { buttonLook } from '../Button/Button';

export interface LanguageButtonProps extends Omit<
  AriaButtonProps,
  'children' | 'className' | 'style' | 'isPending'
> {
  /** The language code, for example “EN”. */
  label: string;
}

/**
 * The NavBar's language Button: a tertiary md Button with a globe, the code and a chevron-down. It
 * is Button's own look with 8px side padding (px-2) instead of px-4, an exception that belongs to
 * the NavBar (decision 045). Height, radius, touch target and focus ring are Button's. Internal:
 * the NavBar renders it, and it is not exported from the package.
 */
export function LanguageButton({ label, ...props }: LanguageButtonProps) {
  const { base, variants, sizes, gaps, iconBeforeSize } = buttonLook;
  return (
    <AriaButton {...props} className={cx(base, variants.tertiary, sizes.mdTight)}>
      <span className={cx('inline-flex items-center', gaps.md)}>
        <Globe aria-hidden className={iconBeforeSize.md} />
        <span>{label}</span>
        <ChevronDown aria-hidden className="size-4" />
      </span>
    </AriaButton>
  );
}
