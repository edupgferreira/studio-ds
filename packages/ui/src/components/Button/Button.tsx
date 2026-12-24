import { useRef } from 'react';
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components';
import { cx } from '../../utils/cx';
import type { IconComponent } from '../../utils/icon';
import { useBusy } from '../../utils/useBusy';
import { useBarSize } from '../../utils/barSize';
import { Spinner } from '../Spinner';

export interface ButtonProps extends Omit<
  AriaButtonProps,
  'children' | 'className' | 'style' | 'isPending'
> {
  /** Emphasis runs primary, subtle, secondary, tertiary. Danger and highlight are roles. */
  variant?: 'primary' | 'subtle' | 'secondary' | 'tertiary' | 'danger' | 'highlight';
  /** sm (32px) is for desktop only; md (default) is 40px with a 48px touch target; lg is 48px. In a NavBar the bar's size is the default. */
  size?: 'sm' | 'md' | 'lg';
  /** The button's text. Figma's `✏️ label`. */
  label: string;
  /** An icon component, for example a lucide-react icon. */
  iconBefore?: IconComponent;
  iconAfter?: IconComponent;
  /** Keeps the width, hides the content and shows a Spinner. Sets aria-busy. */
  isLoading?: boolean;
}

const base =
  'relative inline-flex shrink-0 cursor-pointer items-center justify-center outline-none hover-fade ' +
  'data-disabled:cursor-not-allowed data-pending:cursor-progress';

// The secondary border is drawn inside by ::after (::before is the touch target), so it takes no
// space, as in Figma (decision 067). Hover and pressed share one look. Strong fills show the focus ring 2px outside.
const variants = {
  primary:
    'bg-neutral-strong text-neutral-inverse data-hovered:bg-neutral-strong-hover ' +
    'data-pressed:bg-neutral-strong-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:text-neutral-disabled data-focus-visible:focus-ring-outside',
  subtle:
    'bg-neutral-subtle text-neutral-default data-hovered:bg-neutral-subtle-hover ' +
    'data-pressed:bg-neutral-subtle-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:text-neutral-disabled data-focus-visible:focus-ring-edge',
  secondary:
    'after:pointer-events-none after:absolute after:inset-0 after:border after:border-neutral-default after:hover-fade bg-neutral-base text-neutral-default ' +
    'data-hovered:after:border-neutral-hover data-hovered:bg-neutral-base-hover ' +
    'data-pressed:after:border-neutral-hover data-pressed:bg-neutral-base-hover ' +
    'data-disabled:after:border-neutral-disabled data-disabled:bg-neutral-base ' +
    'data-disabled:text-neutral-disabled data-focus-visible:focus-ring-edge',
  tertiary:
    'text-neutral-default data-hovered:bg-neutral-base-hover ' +
    'data-pressed:bg-neutral-base-hover ' +
    'data-disabled:text-neutral-disabled data-focus-visible:focus-ring-edge',
  danger:
    'bg-danger-default text-neutral-on-solid data-hovered:bg-danger-hover ' +
    'data-pressed:bg-danger-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:text-neutral-disabled data-focus-visible:focus-ring-outside',
  highlight:
    'bg-highlight-strong text-neutral-on-solid data-hovered:bg-highlight-strong-hover ' +
    'data-pressed:bg-highlight-strong-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:text-neutral-disabled data-focus-visible:focus-ring-outside',
} as const;

const sizes = {
  sm: 'h-8 rounded-sm after:rounded-sm px-3 body-sm-semibold',
  md: 'touch-target h-10 rounded-md after:rounded-md px-4 body-sm-semibold',
  lg: 'h-12 rounded-lg after:rounded-lg px-5 body-md-semibold',
  // The NavBar's LanguageButton only (decisions 045 and 082): its side padding matches the
  // NavBarItems' (px-2 at sm, px-3 at md) instead of Button's px-3 / px-4. Not public sizes.
  navSm: 'h-8 rounded-sm after:rounded-sm px-2 body-sm-semibold',
  navMd: 'touch-target h-10 rounded-md after:rounded-md px-3 body-sm-semibold',
} as const;

// The gap between the icons and the label.
const gaps = { sm: 'gap-1', md: 'gap-2', lg: 'gap-2' } as const;

// Icon before is 16px in sm and 20px otherwise; the icon after is always 16px.
const iconBeforeSize = { sm: 'size-4', md: 'size-5', lg: 'size-5' } as const;

// The Spinner follows the label colour on strong fills and uses the highlight colour elsewhere.
const strong = new Set(['primary', 'danger', 'highlight']);

export function Button({
  variant = 'primary',
  size: sizeProp,
  label,
  iconBefore: IconBefore,
  iconAfter: IconAfter,
  isLoading = false,
  ...props
}: ButtonProps) {
  // Inside a NavBar from lg the bar's size is the default (decision 082); `size` wins.
  const barSize = useBarSize();
  const size = sizeProp ?? barSize ?? 'md';
  const ref = useRef<HTMLButtonElement>(null);
  useBusy(ref, isLoading);

  return (
    <AriaButton
      {...props}
      ref={ref}
      isPending={isLoading}
      className={cx(base, variants[variant], sizes[size])}
    >
      <span className={cx('inline-flex items-center', gaps[size], isLoading && 'opacity-0')}>
        {IconBefore && <IconBefore aria-hidden className={iconBeforeSize[size]} />}
        <span>{label}</span>
        {IconAfter && <IconAfter aria-hidden className="size-4" />}
      </span>
      {isLoading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner
            size={size === 'sm' ? 'sm' : 'md'}
            tone={strong.has(variant) ? 'current' : 'highlight'}
          />
        </span>
      )}
    </AriaButton>
  );
}

/**
 * Button's style map, shared with components that need a Button look without a new public size or
 * variant (the NavBar's LanguageButton). Not exported from the package index.
 */
export const buttonLook = { base, variants, sizes, gaps, iconBeforeSize } as const;
