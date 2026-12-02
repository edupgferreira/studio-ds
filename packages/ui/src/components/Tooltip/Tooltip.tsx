import {
  Tooltip as AriaTooltip,
  TooltipTrigger as AriaTooltipTrigger,
  type TooltipProps as AriaTooltipProps,
  type TooltipTriggerComponentProps,
} from 'react-aria-components';
import { cx } from '../../utils/cx';

export interface TooltipProps extends Pick<AriaTooltipProps, 'placement'> {
  /** The text. Keep it short: it wraps to two lines at most, then truncates. */
  label: string;
}

// Background/Neutral/Strong, radius-sm, 4px by 8px padding, 12/16 regular in Text/Neutral/On Solid,
// centred, at most container-xs wide and two lines. No arrow. It is above everything (z-tooltip)
// and fades at duration-fast: in with ease-enter, out with ease-exit.
const bubble =
  'max-w-xs rounded-sm bg-neutral-strong px-2 py-1 text-center line-clamp-2 body-xs-regular text-neutral-on-solid';

const motion =
  'transition-opacity duration-fast data-entering:opacity-0 data-entering:ease-enter ' +
  'data-exiting:opacity-0 data-exiting:ease-exit';

// A Tooltip sits space-2 (8px) from its trigger.
const offset = 8;

// delay-tooltip is 700ms.
const delay = 700;

/**
 * The tooltip's look without the trigger, so the docs can show it on the page.
 * @internal
 */
export function TooltipBubble({ label }: Pick<TooltipProps, 'label'>) {
  return <span className={cx(bubble, 'w-fit')}>{label}</span>;
}

/**
 * Wraps a trigger and a Tooltip. Shows after `delay-tooltip` (700ms) on hover, straight away on
 * keyboard focus, and the next tooltip shows instantly once one is open.
 */
export function TooltipTrigger(props: TooltipTriggerComponentProps) {
  return <AriaTooltipTrigger delay={delay} {...props} />;
}

/** A short label that names or explains a control. Not for essential or interactive content. */
export function Tooltip({ label, placement = 'top' }: TooltipProps) {
  return (
    <AriaTooltip placement={placement} offset={offset} className={cx(bubble, motion, 'z-tooltip')}>
      {label}
    </AriaTooltip>
  );
}
