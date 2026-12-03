import { useId } from 'react';
import { Check, Minus } from 'lucide-react';
import {
  Checkbox as AriaCheckbox,
  type CheckboxProps as AriaCheckboxProps,
} from 'react-aria-components';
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

export interface CheckboxProps extends Pick<
  AriaCheckboxProps,
  | 'isSelected'
  | 'defaultSelected'
  | 'onChange'
  | 'isIndeterminate'
  | 'isDisabled'
  | 'isRequired'
  | 'value'
  | 'name'
  | 'id'
  | 'autoFocus'
  | 'onFocus'
  | 'onBlur'
  | 'aria-label'
  | 'aria-describedby'
> {
  /** `highlight` fills the box with the highlight colour instead of the strong neutral. A CheckboxGroup sets it for its items. */
  variant?: ChoiceVariant;
  /** md is a 20px box with 16px text, sm a 16px box with 14px text. A CheckboxGroup sets it for its items. */
  size?: ChoiceSize;
  /** `error` draws a red border (or a red fill when checked) and sets `aria-invalid`. In a group, set it on the group. */
  validation?: 'none' | 'error';
  /** The visible label. Figma's `✏️ label`. */
  label: string;
  /** Hides the label visually but keeps it for screen readers. Figma's `showLabel`, turned round. */
  hideLabel?: boolean;
  /** Auxiliary text under the label. Figma's `showDescription` is whether you pass it. */
  description?: string;
}

/** A box that can be checked, unchecked or indeterminate. */
export function Checkbox({
  variant,
  size,
  validation,
  label,
  hideLabel = false,
  description,
  ...props
}: CheckboxProps) {
  const group = useChoiceGroup();
  const descriptionId = useId();
  const resolvedSize = size ?? group.size;
  const resolvedVariant = variant ?? group.variant;
  return (
    <AriaCheckbox
      {...props}
      isInvalid={validation === 'error' ? true : undefined}
      aria-describedby={
        description && !hideLabel
          ? [props['aria-describedby'], descriptionId].filter(Boolean).join(' ')
          : props['aria-describedby']
      }
      aria-label={hideLabel ? (props['aria-label'] ?? label) : props['aria-label']}
      className={choiceRow}
    >
      {({ isSelected, isIndeterminate, isHovered, isFocusVisible, isDisabled, isInvalid }) => {
        const Mark = isIndeterminate ? Minus : Check;
        return (
          <>
            <span className={choiceControlCell[resolvedSize]}>
              <span
                data-filled={isSelected || isIndeterminate || undefined}
                data-hovered={isHovered || undefined}
                data-focus-visible={isFocusVisible || undefined}
                data-disabled={isDisabled || undefined}
                data-invalid={isInvalid || undefined}
                className={cx(
                  choiceBoxBase,
                  resolvedSize === 'sm'
                    ? 'size-4 rounded-xs before:rounded-xs'
                    : 'size-5 rounded-xs before:rounded-xs',
                  choiceFilled[resolvedVariant],
                  choiceFilledInvalid,
                  choiceFilledDisabled,
                )}
              >
                {(isSelected || isIndeterminate) && (
                  <Mark
                    aria-hidden
                    className={cx(
                      'relative',
                      resolvedSize === 'sm' ? 'size-4' : 'size-5',
                      choiceMark[resolvedVariant],
                    )}
                  />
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
        );
      }}
    </AriaCheckbox>
  );
}
