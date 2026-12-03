import type { ReactNode } from 'react';
import {
  Label,
  RadioGroup as AriaRadioGroup,
  Text,
  type RadioGroupProps as AriaRadioGroupProps,
} from 'react-aria-components';
import {
  ChoiceGroupContext,
  choiceGroup,
  choiceGroupDescription,
  choiceGroupLabel,
  choiceItems,
  type ChoiceSize,
  type ChoiceVariant,
} from '../Choice/choice';

export interface RadioGroupProps extends Pick<
  AriaRadioGroupProps,
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'isDisabled'
  | 'isReadOnly'
  | 'isRequired'
  | 'name'
  | 'id'
  | 'aria-label'
  | 'aria-describedby'
> {
  /** Passed to every Radio in the group. */
  size?: ChoiceSize;
  /** Passed to every Radio in the group. */
  variant?: ChoiceVariant;
  /** `error` shows every circle in error and the description in red, and sets `aria-invalid`. */
  validation?: 'none' | 'error';
  orientation?: 'vertical' | 'horizontal';
  /** The group's label. Figma's `✏️ label`. */
  label: string;
  /** Adds “(optional)” after the label. */
  optional?: boolean;
  /** Auxiliary text under the items. In error it is the message, in red. */
  description?: string;
  /** The Radios. */
  children: ReactNode;
}

/** A set of Radios, one of which is chosen, with a label, a description and a shared size, variant and validation. */
export function RadioGroup({
  size = 'md',
  variant = 'default',
  validation = 'none',
  orientation = 'vertical',
  label,
  optional = false,
  description,
  children,
  ...props
}: RadioGroupProps) {
  const invalid = validation === 'error';
  return (
    <ChoiceGroupContext.Provider value={{ size, variant }}>
      <AriaRadioGroup
        {...props}
        isInvalid={invalid}
        orientation={orientation}
        className={choiceGroup}
      >
        <Label className={choiceGroupLabel}>
          <span className="body-sm-semibold text-neutral-default">{label}</span>
          {optional && <span className="body-sm-regular text-neutral-subtlest">(optional)</span>}
        </Label>
        <div className={choiceItems[orientation][size]}>{children}</div>
        {description && (
          <Text
            slot="description"
            data-invalid={invalid || undefined}
            className={choiceGroupDescription}
          >
            {description}
          </Text>
        )}
      </AriaRadioGroup>
    </ChoiceGroupContext.Provider>
  );
}
