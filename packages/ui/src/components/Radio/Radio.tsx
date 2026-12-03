import { useId } from 'react';
import { Radio as AriaRadio, type RadioProps as AriaRadioProps } from 'react-aria-components';
import { cx } from '../../utils/cx';
import {
  choiceBoxBase,
  choiceControlCell,
  choiceDescription,
  choiceDescriptionColour,
  choiceFilled,
  choiceFilledDisabled,
  choiceFilledInvalid,
  choiceLabel,
  choiceLabelColour,
  choiceMark,
  choiceRow,
  useChoiceGroup,
  type ChoiceSize,
  type ChoiceVariant,
} from '../Choice/choice';

export interface RadioProps extends Pick<
  AriaRadioProps,
  | 'value'
  | 'isDisabled'
  | 'id'
  | 'autoFocus'
  | 'onFocus'
  | 'onBlur'
  | 'aria-label'
  | 'aria-describedby'
> {
  /** `highlight` fills the selected circle with the highlight colour. A RadioGroup sets it for its items. */
  variant?: ChoiceVariant;
  /** md is a 20px circle with 16px text, sm a 16px circle with 14px text. A RadioGroup sets it for its items. */
  size?: ChoiceSize;
  /** The visible label. Figma's `✏️ label`. */
  label: string;
  /** Hides the label visually but keeps it for screen readers. Figma's `showLabel`, turned round. */
  hideLabel?: boolean;
  /** Auxiliary text under the label. Figma's `showDescription` is whether you pass it. */
  description?: string;
}

/** One choice in a RadioGroup. */
export function Radio({
  variant,
  size,
  label,
  hideLabel = false,
  description,
  ...props
}: RadioProps) {
  const group = useChoiceGroup();
  const resolvedSize = size ?? group.size;
  const resolvedVariant = variant ?? group.variant;
  const descriptionId = useId();
  return (
    <AriaRadio
      {...props}
      aria-describedby={
        description && !hideLabel
          ? [props['aria-describedby'], descriptionId].filter(Boolean).join(' ')
          : props['aria-describedby']
      }
      aria-label={hideLabel ? (props['aria-label'] ?? label) : props['aria-label']}
      className={choiceRow}
    >
      {({ isSelected, isHovered, isFocusVisible, isDisabled, isInvalid }) => (
        <>
          <span className={choiceControlCell[resolvedSize]}>
            <span
              data-filled={isSelected || undefined}
              data-hovered={isHovered || undefined}
              data-focus-visible={isFocusVisible || undefined}
              data-disabled={isDisabled || undefined}
              data-invalid={isInvalid || undefined}
              className={cx(
                choiceBoxBase,
                'rounded-full before:rounded-full',
                resolvedSize === 'sm' ? 'size-4' : 'size-5',
                choiceFilled[resolvedVariant],
                choiceFilledInvalid,
                choiceFilledDisabled,
              )}
            >
              {isSelected && (
                <svg
                  aria-hidden
                  viewBox="0 0 8 8"
                  className={cx('relative size-2', choiceMark[resolvedVariant])}
                >
                  <circle cx="4" cy="4" r="4" fill="currentColor" />
                </svg>
              )}
            </span>
          </span>
          {!hideLabel && (
            <span className="flex min-w-0 flex-col">
              <span className={cx(choiceLabel[resolvedSize], choiceLabelColour)}>{label}</span>
              {description && (
                <span
                  id={descriptionId}
                  className={cx(choiceDescription[resolvedSize], choiceDescriptionColour)}
                >
                  {description}
                </span>
              )}
            </span>
          )}
        </>
      )}
    </AriaRadio>
  );
}
