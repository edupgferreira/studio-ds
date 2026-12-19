import { ChevronDown, Globe } from 'lucide-react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cx } from '../../utils/cx';
import { useBarSize } from '../../utils/barSize';
import { buttonLook } from '../Button/Button';

export interface LanguageButtonProps extends Omit<
  AriaButtonProps,
  'children' | 'className' | 'style' | 'isPending'
> {
  /** The language code, for example “EN”. */
  label: string;
}

/**
 * The NavBar's language Button: a tertiary Button with a globe, the code and a chevron-down, at the
 * bar's size (sm 32px, md 40px). It is Button's own look with the NavBarItems' side padding (px-2 at
 * sm, px-3 at md) instead of Button's px-3 / px-4, an exception that belongs to the NavBar
 * (decisions 045 and 082), so every item in the bar has the same side padding. Height, radius, touch
 * target and focus ring are Button's. Internal: the NavBar renders it, and it is not exported from
 * the package.
 */
export function LanguageButton({ label, ...props }: LanguageButtonProps) {
  const { base, variants, sizes, gaps, iconBeforeSize } = buttonLook;
  const size = useBarSize() ?? 'md';
  return (
    <AriaButton
      {...props}
      className={cx(base, variants.tertiary, size === 'sm' ? sizes.navSm : sizes.navMd)}
    >
      <span className={cx('inline-flex items-center', gaps[size])}>
        <Globe aria-hidden className={iconBeforeSize[size]} />
        <span>{label}</span>
        <ChevronDown aria-hidden className="size-4" />
      </span>
    </AriaButton>
  );
}
