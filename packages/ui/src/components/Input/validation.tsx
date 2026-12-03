import { useEffect, type RefObject } from 'react';
import { Text } from 'react-aria-components';

// The rules shared by Input, Select, Autocomplete, CheckboxGroup and RadioGroup (decision 058).
//
// Required fields aren't marked: `optional` adds “(optional)” and nothing else. `isRequired` adds
// `aria-required` and validates on submit through React Aria's form validation
// (`validationBehavior="native"`, inside a React Aria `Form`). A required field shows no error until
// a submit fails: not on load, on first focus or when people tab past it empty. After a failed
// submit it shows `validation="error"` with `errorMessage` in place of the description, and the
// error clears as soon as the value is valid. Fields outside a form are neither required nor marked.

/** Warns in development when a field is both required and optional, or required with no message. */
export function useFieldRules(
  component: string,
  {
    isRequired,
    optional,
    errorMessage,
  }: { isRequired?: boolean; optional?: boolean; errorMessage?: string },
) {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    if (isRequired && optional)
      console.warn(
        `${component}: isRequired and optional are both set. A field is one or the other: required fields aren't marked, and optional ones say “(optional)”.`,
      );
    if (isRequired && !optional && !errorMessage)
      console.warn(
        `${component}: isRequired without errorMessage. Say what to do (“Enter your email address”), never “This field is required”.`,
      );
  }, [component, isRequired, optional, errorMessage]);
}

/**
 * The description under a field. While the field is in error, `errorMessage` takes its place (in
 * red), so the message says what to do. Without an `errorMessage` the description stays.
 */
export function FieldMessage({
  description,
  errorMessage,
  invalid,
  className,
}: {
  description?: string;
  errorMessage?: string;
  invalid: boolean;
  className: string;
}) {
  const text = invalid && errorMessage ? errorMessage : description;
  if (!text) return null;
  return (
    <Text slot="description" data-invalid={invalid || undefined} className={className}>
      {text}
    </Text>
  );
}

/**
 * Clears a field's error as soon as its value is valid. React Aria's native validation re-checks a
 * text field on the `change` event, which the browser fires on blur: this fires it as people type,
 * once the error is showing and the value has become valid.
 */
export function useClearWhenValid(ref: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const input = ref.current;
    if (!input) return;
    const onInput = () => {
      if (input.getAttribute('aria-invalid') === 'true' && input.validity.valid)
        input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    input.addEventListener('input', onInput);
    return () => input.removeEventListener('input', onInput);
  }, [ref]);
}
