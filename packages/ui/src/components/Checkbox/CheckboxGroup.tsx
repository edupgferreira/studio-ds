import {
  CheckboxGroup as AriaCheckboxGroup,
  Label,
  type CheckboxGroupProps as AriaCheckboxGroupProps,
} from 'react-aria-components';
import type { ReactNode } from 'react';
import { cx } from '../../utils/cx';
import {
  ChoiceGroupContext,
  choiceGroup,
  choiceGroupDescription,
  choiceGroupLabel,
  choiceItems,
  type ChoiceSize,
  type ChoiceVariant,
} from '../Choice/choice';
import { FieldMessage, useFieldRules } from '../Input/validation';

export interface CheckboxGroupProps extends Pick<
  AriaCheckboxGroupProps,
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
  /** Passed to every Checkbox in the group. */
  size?: ChoiceSize;
  /** Passed to every Checkbox in the group. */
  variant?: ChoiceVariant;
  /** `error` shows every box in error and the description in red, and sets `aria-invalid`. */
  validation?: 'none' | 'error';
  orientation?: 'vertical' | 'horizontal';
  /** The group's label. Figma's `✏️ label`. */
  label: string;
  /** What to do when the group is in error, shown in red in place of the description: “Select a project type”. */
  errorMessage?: string;
  /** Adds “(optional)” after the label. Never together with `isRequired`. */
  optional?: boolean;
  /** Auxiliary text under the items. In error it is the message, in red. */
  description?: string;
  /** The Checkboxes. */
  children: ReactNode;
}

/** A set of Checkboxes with a label, a description and a shared size, variant and validation. */
export function CheckboxGroup({
  size = 'md',
  variant = 'default',
  validation = 'none',
  orientation = 'vertical',
  label,
  optional = false,
  description,
  errorMessage,
  children,
  ...props
}: CheckboxGroupProps) {
  const forcedInvalid = validation === 'error';
  useFieldRules('CheckboxGroup', { isRequired: props.isRequired, optional, errorMessage });
  return (
    <ChoiceGroupContext.Provider value={{ size, variant }}>
      <AriaCheckboxGroup
        {...props}
        validationBehavior="native"
        isInvalid={forcedInvalid || undefined}
        className={choiceGroup}
      >
        {({ isInvalid }) => (
          <>
            <Label className={choiceGroupLabel}>
              <span className="body-sm-semibold text-neutral-default">{label}</span>
              {optional && (
                <span className="body-sm-regular text-neutral-subtlest">(optional)</span>
              )}
            </Label>
            <div className={cx(choiceItems[orientation][size])}>{children}</div>
            <FieldMessage
              description={description}
              errorMessage={errorMessage}
              invalid={!!isInvalid}
              className={choiceGroupDescription}
            />
          </>
        )}
      </AriaCheckboxGroup>
    </ChoiceGroupContext.Provider>
  );
}
