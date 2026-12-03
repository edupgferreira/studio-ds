import {
  CheckboxGroup as AriaCheckboxGroup,
  Label,
  Text,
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
  /** Adds “(optional)” after the label. */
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
  children,
  ...props
}: CheckboxGroupProps) {
  const invalid = validation === 'error';
  return (
    <ChoiceGroupContext.Provider value={{ size, variant }}>
      <AriaCheckboxGroup {...props} isInvalid={invalid} className={choiceGroup}>
        <Label className={choiceGroupLabel}>
          <span className="body-sm-semibold text-neutral-default">{label}</span>
          {optional && <span className="body-sm-regular text-neutral-subtlest">(optional)</span>}
        </Label>
        <div className={cx(choiceItems[orientation][size])}>{children}</div>
        {description && (
          <Text
            slot="description"
            data-invalid={invalid || undefined}
            className={choiceGroupDescription}
          >
            {description}
          </Text>
        )}
      </AriaCheckboxGroup>
    </ChoiceGroupContext.Provider>
  );
}
