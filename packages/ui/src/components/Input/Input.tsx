import { useRef, useState } from 'react';
import { CircleExclamationPoint, Eye, EyeOff } from 'lucide-react';
import {
  Group,
  Input as AriaInput,
  Label,
  SearchField,
  TextField,
  type TextFieldProps,
} from 'react-aria-components';
import { cx } from '../../utils/cx';
import type { IconComponent } from '../../utils/icon';
import { CloseButton } from '../CloseButton';
import { IconButton } from '../IconButton';
import { FieldMessage, useClearWhenValid, useFieldRules } from './validation';
import {
  fieldBox,
  fieldBoxSizes,
  fieldDescription,
  fieldInput,
  fieldLabel,
  fieldNecessity,
  fieldTextSizes,
} from './field';

export interface InputProps extends Pick<
  TextFieldProps,
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'isDisabled'
  | 'isReadOnly'
  | 'isRequired'
  | 'name'
  | 'autoComplete'
  | 'autoFocus'
  | 'inputMode'
  | 'maxLength'
  | 'minLength'
  | 'pattern'
  | 'id'
  | 'onFocus'
  | 'onBlur'
  | 'aria-label'
  | 'aria-describedby'
> {
  /** md is 40px and lg is 48px. The text is 16px on phones and 14px from md (lg is always 16px). */
  size?: 'md' | 'lg';
  /** `error` shows a red border, a red StatusIcon and a red description, and sets `aria-invalid`. */
  validation?: 'none' | 'error';
  /** The visible label. Figma's `✏️ label`. */
  label: string;
  /** Hides the label visually but keeps it for screen readers. Figma's `showLabel`, turned round. */
  hideLabel?: boolean;
  placeholder?: string;
  /** Auxiliary text under the field. In error it is the message, in red. Figma's `showDescription` is whether you pass it. */
  description?: string;
  /**
   * What to do when the field is in error, shown in red in place of the description: “Enter your
   * email address”. Never “This field is required”.
   */
  errorMessage?: string;
  /** Adds “(optional)” after the label. Never together with `isRequired`. */
  optional?: boolean;
  /** An icon component, for example a lucide-react icon. It is decorative. */
  iconBefore?: IconComponent;
  /**
   * Code only: Figma has no type variant. It sets the phone keyboard, autofill and the browser's own
   * checks, not the look. Pair it with `autoComplete`. A search box is an Input with `iconBefore` and `clearable`.
   */
  type?: 'text' | 'email' | 'tel' | 'url' | 'password' | 'search';
  /**
   * Shows the eye button that shows or hides the password (IconButton sm, tertiary, circle, at the
   * end of the field). For `type="password"`. It doesn't show when `clearable` is on.
   */
  revealable?: boolean;
  /** The reveal button's `aria-label` while the password is hidden. Set it to translate it. */
  showPasswordLabel?: string;
  /** The reveal button's `aria-label` while the password shows. Set it to translate it. */
  hidePasswordLabel?: string;
  /** Shows a CloseButton (sm) that clears the value once there is one. Never when read-only. Uses React Aria's SearchField. */
  clearable?: boolean;
}

/** A single-line text field. */
export function Input({
  size = 'md',
  validation = 'none',
  label,
  hideLabel = false,
  placeholder,
  description,
  errorMessage,
  optional = false,
  iconBefore: IconBefore,
  clearable = false,
  isDisabled,
  isReadOnly,
  type = 'text',
  revealable = false,
  showPasswordLabel = 'Show password',
  hidePasswordLabel = 'Hide password',
  ...props
}: InputProps) {
  const forcedInvalid = validation === 'error';
  useFieldRules('Input', { isRequired: props.isRequired, optional, errorMessage });
  const Root = clearable ? SearchField : TextField;
  const inputRef = useRef<HTMLInputElement>(null);
  useClearWhenValid(inputRef);
  const [shown, setShown] = useState(false);
  const reveal = revealable && !clearable;
  // A revealable field switches between password and text; the button keeps focus.
  const fieldType = reveal ? (shown ? 'text' : 'password') : type;
  return (
    <Root
      {...props}
      {...(clearable ? {} : { type: fieldType })}
      isDisabled={isDisabled}
      isReadOnly={isReadOnly}
      validationBehavior="native"
      isInvalid={forcedInvalid || undefined}
      className="group flex w-full flex-col gap-2"
    >
      {({ isEmpty, isInvalid }: { isEmpty?: boolean; isInvalid?: boolean }) => {
        const invalid = !!isInvalid;
        return (
          <>
            <Label className={cx('flex items-baseline gap-1', hideLabel && 'sr-only')}>
              <span className={cx('text-neutral-default', fieldLabel[size])}>{label}</span>
              {optional && (
                <span className={cx('text-neutral-subtlest', fieldNecessity[size])}>
                  (optional)
                </span>
              )}
            </Label>
            <div className="flex flex-col gap-1">
              <Group
                role="presentation"
                isDisabled={isDisabled}
                isInvalid={invalid}
                className={cx(fieldBox, fieldBoxSizes[size])}
              >
                {IconBefore && (
                  <IconBefore
                    aria-hidden
                    className="size-5 shrink-0 icon-neutral-subtle group-data-disabled:icon-neutral-disabled"
                  />
                )}
                <AriaInput
                  ref={inputRef}
                  placeholder={placeholder}
                  className={cx(fieldInput, fieldTextSizes[size])}
                />
                {invalid && (
                  <CircleExclamationPoint
                    aria-hidden
                    className="size-5 shrink-0 icon-danger-default"
                  />
                )}
                {clearable && !isEmpty && !isReadOnly && <CloseButton label="Clear" size="sm" />}
                {reveal && (
                  <IconButton
                    icon={shown ? EyeOff : Eye}
                    label={shown ? hidePasswordLabel : showPasswordLabel}
                    size="sm"
                    variant="tertiary"
                    shape="circle"
                    isDisabled={isDisabled}
                    onPress={() => setShown((v) => !v)}
                  />
                )}
              </Group>
              <FieldMessage
                description={description}
                errorMessage={errorMessage}
                invalid={invalid}
                className={fieldDescription}
              />
            </div>
          </>
        );
      }}
    </Root>
  );
}
