import { useId } from 'react';
import { Switch as AriaSwitch, type SwitchProps as AriaSwitchProps } from 'react-aria-components';
import { cx } from '../../utils/cx';
import {
  choiceControlCell,
  choiceDescription,
  choiceDescriptionColour,
  choiceLabel,
  choiceLabelColour,
  choiceRow,
  type ChoiceSize,
  type ChoiceVariant,
} from '../Choice/choice';

export interface SwitchProps extends Pick<
  AriaSwitchProps,
  | 'isSelected'
  | 'defaultSelected'
  | 'onChange'
  | 'isDisabled'
  | 'isReadOnly'
  | 'name'
  | 'value'
  | 'id'
  | 'autoFocus'
  | 'onFocus'
  | 'onBlur'
  | 'aria-label'
  | 'aria-describedby'
> {
  /** `highlight` fills the track with the highlight colour when on. */
  variant?: ChoiceVariant;
  /** md is a 36 × 20px track with 16px text, sm a 28 × 16px track with 14px text (dense desktop layouts). */
  size?: ChoiceSize;
  /** The visible label. Figma's `✏️ label`. */
  label: string;
  /** Hides the label visually but keeps it for screen readers. Figma's `showLabel`, turned round. */
  hideLabel?: boolean;
  /** Auxiliary text under the label. Figma's `showDescription` is whether you pass it. */
  description?: string;
}

// Track: off is 1px Border/Neutral/Strong on Base (the border is drawn inside), on is a strong
// fill. The handle is as big as the track is tall, and the knob sits centred in it (a 2px inset).
const track = {
  sm: 'h-4 w-7 before:rounded-full',
  md: 'h-5 w-9 before:rounded-full',
} as const;
const handle = {
  sm: 'size-4 data-selected:translate-x-3',
  md: 'size-5 data-selected:translate-x-4',
} as const;
const knob = { sm: 'size-3', md: 'size-4' } as const;

const trackLook =
  'relative flex shrink-0 items-center rounded-full bg-neutral-base outline-none ' +
  'hover-fade before:hover-fade ' +
  'before:pointer-events-none before:absolute before:inset-0 before:border before:border-neutral-strong ' +
  'data-hovered:bg-neutral-base-hover data-hovered:before:border-neutral-strong-hover ' +
  'data-focus-visible:focus-ring-edge ' +
  'data-disabled:bg-neutral-disabled data-disabled:before:border-neutral-disabled ' +
  'data-disabled:data-hovered:bg-neutral-disabled data-disabled:data-hovered:before:border-neutral-disabled ' +
  'data-filled:before:border-transparent data-filled:data-focus-visible:focus-ring-outside ' +
  'data-filled:data-disabled:bg-neutral-disabled data-filled:data-disabled:data-hovered:bg-neutral-disabled';

const trackFilled = {
  default: 'data-filled:bg-neutral-strong data-filled:data-hovered:bg-neutral-strong-hover',
  highlight: 'data-filled:bg-highlight-default data-filled:data-hovered:bg-highlight-hover',
} as const;

// The knob is an icon colour, so it is a circle drawn in currentColor: Icon/Neutral/Subtle off,
// Inverse on a neutral track, On Solid on a highlight track, Disabled when disabled.
function knobColour(isSelected: boolean, isDisabled: boolean, variant: ChoiceVariant) {
  if (isDisabled) return 'icon-neutral-disabled';
  if (!isSelected) return 'icon-neutral-subtle';
  return variant === 'highlight' ? 'icon-neutral-on-solid' : 'icon-neutral-inverse';
}

/** Turns a single setting on or off, taking effect straight away. */
export function Switch({
  variant = 'default',
  size = 'md',
  label,
  hideLabel = false,
  description,
  ...props
}: SwitchProps) {
  const descriptionId = useId();
  return (
    <AriaSwitch
      {...props}
      aria-describedby={
        description && !hideLabel
          ? [props['aria-describedby'], descriptionId].filter(Boolean).join(' ')
          : props['aria-describedby']
      }
      aria-label={hideLabel ? (props['aria-label'] ?? label) : props['aria-label']}
      className={choiceRow}
    >
      {({ isSelected, isHovered, isFocusVisible, isDisabled }) => (
        <>
          <span className={cx(choiceControlCell[size], size === 'md' ? 'w-9' : 'w-7')}>
            <span
              data-filled={isSelected || undefined}
              data-hovered={isHovered || undefined}
              data-focus-visible={isFocusVisible || undefined}
              data-disabled={isDisabled || undefined}
              className={cx(trackLook, track[size], trackFilled[variant])}
            >
              <span
                data-selected={isSelected || undefined}
                className={cx(
                  'relative flex items-center justify-center motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard',
                  handle[size],
                )}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className={cx(knob[size], knobColour(isSelected, isDisabled, variant))}
                >
                  <circle cx="8" cy="8" r="8" fill="currentColor" />
                </svg>
              </span>
            </span>
          </span>
          {!hideLabel && (
            <span className="flex min-w-0 flex-col">
              <span className={cx(choiceLabel[size], choiceLabelColour)}>{label}</span>
              {description && (
                <span
                  id={descriptionId}
                  className={cx(choiceDescription[size], choiceDescriptionColour)}
                >
                  {description}
                </span>
              )}
            </span>
          )}
        </>
      )}
    </AriaSwitch>
  );
}
