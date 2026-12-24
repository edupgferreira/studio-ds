import { useRef, useState } from 'react';
import {
  Button as AriaButton,
  ToggleButton as AriaToggleButton,
  type ButtonProps as AriaButtonProps,
} from 'react-aria-components';
import { cx } from '../../utils/cx';
import type { IconComponent } from '../../utils/icon';
import { useBarSize } from '../../utils/barSize';
import { useBusy } from '../../utils/useBusy';
import { Spinner } from '../Spinner';

// The props both React Aria buttons share (a pressable Button and a ToggleButton).
interface IconButtonBase extends Pick<
  AriaButtonProps,
  | 'isDisabled'
  | 'autoFocus'
  | 'id'
  | 'excludeFromTabOrder'
  | 'onPress'
  | 'onPressStart'
  | 'onPressEnd'
  | 'onPressChange'
  | 'onPressUp'
  | 'onFocus'
  | 'onBlur'
  | 'onFocusChange'
  | 'onKeyDown'
  | 'onKeyUp'
  | 'aria-describedby'
> {
  /** The icon, as a component (a lucide-react icon or `Pix`). */
  icon: IconComponent;
  /** Names the action for screen readers (the `aria-label`). Required: the button has no text. */
  label: string;
  /** sm is 32px (desktop only), md (default) is 40px with a 48px touch target, lg is 48px. In a NavBar the bar's size is the default. */
  size?: 'sm' | 'md' | 'lg';
  /** `circle` is fully round. */
  shape?: 'default' | 'circle';
  /** Keeps the size, hides the icon and shows a Spinner. Sets aria-busy. */
  isLoading?: boolean;
}

/** A button that runs an action. Every variant. */
export interface IconButtonPressProps extends IconButtonBase {
  variant?: 'primary' | 'subtle' | 'secondary' | 'tertiary' | 'danger' | 'highlight';
  isSelected?: never;
  defaultSelected?: never;
  onChange?: never;
}

/** A toggle (`aria-pressed`). Only subtle, secondary and tertiary can be selected. */
export interface IconButtonToggleProps extends IconButtonBase {
  variant?: 'subtle' | 'secondary' | 'tertiary';
  /** Controlled selection: the button is a toggle (`aria-pressed`) and takes the strong fill while selected. */
  isSelected?: boolean;
  /** Uncontrolled selection: the starting state of a toggle. */
  defaultSelected?: boolean;
  onChange?: (isSelected: boolean) => void;
}

export type IconButtonProps = IconButtonPressProps | IconButtonToggleProps;

const base =
  'relative inline-flex shrink-0 cursor-pointer items-center justify-center outline-none hover-fade ' +
  'data-disabled:cursor-not-allowed data-pending:cursor-progress';

// The secondary border is drawn inside by ::after (::before is the touch target), so it takes no
// space (decision 067). Hover and pressed share one look. Strong fills show the focus ring 2px outside.
const variants = {
  primary:
    'bg-neutral-strong icon-neutral-inverse data-hovered:bg-neutral-strong-hover ' +
    'data-pressed:bg-neutral-strong-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:icon-neutral-disabled data-focus-visible:focus-ring-outside',
  subtle:
    'bg-neutral-subtle icon-neutral-default data-hovered:bg-neutral-subtle-hover ' +
    'data-pressed:bg-neutral-subtle-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:icon-neutral-disabled data-focus-visible:focus-ring-edge',
  secondary:
    'after:pointer-events-none after:absolute after:inset-0 after:border after:border-neutral-default after:hover-fade bg-neutral-base icon-neutral-default ' +
    'data-hovered:after:border-neutral-hover data-hovered:bg-neutral-base-hover ' +
    'data-pressed:after:border-neutral-hover data-pressed:bg-neutral-base-hover ' +
    'data-disabled:after:border-neutral-disabled data-disabled:bg-neutral-base ' +
    'data-disabled:icon-neutral-disabled data-focus-visible:focus-ring-edge',
  tertiary:
    'icon-neutral-default data-hovered:bg-neutral-base-hover ' +
    'data-pressed:bg-neutral-base-hover data-disabled:icon-neutral-disabled ' +
    'data-focus-visible:focus-ring-edge',
  danger:
    'bg-danger-default icon-neutral-on-solid data-hovered:bg-danger-hover ' +
    'data-pressed:bg-danger-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:icon-neutral-disabled data-focus-visible:focus-ring-outside',
  highlight:
    'bg-highlight-strong icon-neutral-on-solid data-hovered:bg-highlight-strong-hover ' +
    'data-pressed:bg-highlight-strong-hover data-disabled:bg-neutral-disabled ' +
    'data-disabled:icon-neutral-disabled data-focus-visible:focus-ring-outside',
} as const;

// A selected toggle looks the same for subtle, secondary and tertiary: a strong fill. Its border
// is dropped (secondary), and disabled uses Background/Neutral/Selected.
const selectedLook =
  'bg-neutral-strong icon-neutral-inverse data-hovered:bg-neutral-strong-hover ' +
  'data-pressed:bg-neutral-strong-hover data-disabled:bg-neutral-selected ' +
  'data-disabled:icon-neutral-disabled data-focus-visible:focus-ring-outside';

const sizes = {
  sm: { box: 'size-8', icon: 'size-4', spinner: 'sm' },
  md: { box: 'touch-target size-10', icon: 'size-5', spinner: 'md' },
  lg: { box: 'size-12', icon: 'size-6', spinner: 'lg' },
} as const;

const radii = {
  default: {
    sm: 'rounded-sm after:rounded-sm',
    md: 'rounded-md after:rounded-md',
    lg: 'rounded-lg after:rounded-lg',
  },
  circle: {
    sm: 'rounded-full after:rounded-full',
    md: 'rounded-full after:rounded-full',
    lg: 'rounded-full after:rounded-full',
  },
} as const;

// The Spinner follows the icon colour on strong fills and when selected, and is the highlight
// colour on unselected subtle, secondary and tertiary buttons.
const STRONG = new Set(['primary', 'danger', 'highlight']);

export function IconButton(props: IconButtonProps) {
  const {
    variant = 'primary',
    size: sizeProp,
    shape = 'default',
    icon: Icon,
    label,
    isLoading = false,
    isSelected: controlled,
    defaultSelected,
    onChange,
    ...rest
  } = props;
  // Inside a NavBar from lg the bar's size is the default (decision 082); `size` wins.
  const barSize = useBarSize();
  const size = sizeProp ?? barSize ?? 'md';
  const ref = useRef<HTMLButtonElement>(null);
  useBusy(ref, isLoading);
  const [inner, setInner] = useState(defaultSelected ?? false);

  // primary, danger and highlight can't be selected: the selection props are ignored for them, so a
  // Storybook control that sets isSelected on one of them changes nothing.
  const canSelect = !STRONG.has(variant);
  const isToggle =
    canSelect && (controlled !== undefined || defaultSelected !== undefined || onChange);
  const selected = !!isToggle && (controlled ?? inner);
  const className = cx(
    base,
    selected ? selectedLook : variants[variant],
    sizes[size].box,
    radii[shape][size],
  );
  const tone = STRONG.has(variant) || selected ? 'current' : 'highlight';

  const content = (
    <>
      <span className={cx('inline-flex', isLoading && 'opacity-0')}>
        <Icon aria-hidden className={sizes[size].icon} />
      </span>
      {isLoading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <Spinner size={sizes[size].spinner} tone={tone} />
        </span>
      )}
    </>
  );

  if (isToggle) {
    return (
      <AriaToggleButton
        {...rest}
        ref={ref}
        aria-label={label}
        isSelected={selected}
        onChange={(next) => {
          // A loading button ignores presses, as a pressable one does.
          if (isLoading) return;
          setInner(next);
          onChange?.(next);
        }}
        data-pending={isLoading || undefined}
        className={className}
      >
        {content}
      </AriaToggleButton>
    );
  }
  return (
    <AriaButton {...rest} ref={ref} aria-label={label} isPending={isLoading} className={className}>
      {content}
    </AriaButton>
  );
}
