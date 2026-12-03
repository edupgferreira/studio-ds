import { useContext, useRef, type ReactNode } from 'react';
import {
  Button as AriaButton,
  ButtonContext,
  ComboBox,
  ComboBoxStateContext,
  Group,
  Input as AriaInput,
  Label,
  Select as AriaSelect,
  SelectStateContext,
  SelectValue,
  Text,
  type Key,
} from 'react-aria-components';
import { cx } from '../../utils/cx';
import { useBusy } from '../../utils/useBusy';
import type { IconComponent } from '../../utils/icon';
import { CloseButton } from '../CloseButton';
import {
  fieldBox,
  fieldBoxSizes,
  fieldDescription,
  fieldInput,
  fieldLabel,
  fieldNecessity,
  fieldTextSizes,
  type FieldSize,
} from '../Input/field';
import { Spinner } from '../Spinner';
import { TagBadge } from '../Tag/Tag';
import { Chevron, OptionsList } from './parts';

interface SelectBaseProps {
  /** sm is 32px (desktop only), md is 40px, lg is 48px. The text is 16px on phones and 14px from md (lg is always 16px). */
  size?: FieldSize;
  /** `error` shows a red border and a red message, with no alert icon, and sets `aria-invalid`. */
  validation?: 'none' | 'error';
  /** The visible label. Figma's `✏️ label`. */
  label: string;
  /** Hides the label visually but keeps it for screen readers. Figma's `showLabel`, turned round. */
  hideLabel?: boolean;
  placeholder?: string;
  /** Auxiliary text under the field. In error it is the message, in red. Figma's `showDescription` is whether you pass it. */
  description?: string;
  /** Adds “(optional)” after the label. */
  optional?: boolean;
  /** An icon component, for example a lucide-react icon. It is decorative. */
  iconBefore?: IconComponent;
  /** Shows a CloseButton (sm) that clears the choice once there is one. */
  clearable?: boolean;
  /** Shows a Spinner before the chevron, sets `aria-busy`, and shows “Loading…” if the list is empty. */
  isLoading?: boolean;
  isDisabled?: boolean;
  isRequired?: boolean;
  name?: string;
  id?: string;
  'aria-label'?: string;
  /** The options: MenuItems (with MenuSections, Dividers) with an `id` each. */
  children: ReactNode;
}

export interface SingleSelectProps extends SelectBaseProps {
  /** One choice. Typing in the field filters the list. */
  isMulti?: false;
  /** The `id` of the chosen item, for a controlled Select. */
  value?: Key | null;
  /** The `id` of the item that starts chosen. */
  defaultValue?: Key | null;
  onChange?: (value: Key | null) => void;
}

export interface MultiSelectProps extends SelectBaseProps {
  /** Several choices, each shown as a neutral Tag. Backspace removes the last one. */
  isMulti: true;
  /** The `id`s of the chosen items, for a controlled Select. */
  value?: Key[];
  /** The `id`s of the items that start chosen. */
  defaultValue?: Key[];
  onChange?: (value: Key[]) => void;
}

export type SelectProps = SingleSelectProps | MultiSelectProps;

// A multi-select field grows with its Tags: a minimum height instead of a fixed one, and the
// vertical padding that makes one row of Tags (24px) the field's height.
const multiBoxSizes = {
  sm: 'min-h-8 py-1 rounded-sm px-3 before:rounded-sm',
  md: 'min-h-10 py-2 rounded-md px-3 before:rounded-md',
  lg: 'min-h-12 py-3 rounded-lg px-3 before:rounded-lg',
} as const;

function Heading({
  label,
  optional,
  hideLabel,
  size,
}: {
  label: string;
  optional: boolean;
  hideLabel: boolean;
  size: FieldSize;
}) {
  return (
    <Label className={cx('flex items-baseline gap-1', hideLabel && 'sr-only')}>
      <span className={cx('text-neutral-default', fieldLabel[size])}>{label}</span>
      {optional && (
        <span className={cx('text-neutral-subtlest', fieldNecessity[size])}>(optional)</span>
      )}
    </Label>
  );
}

function Description({ text, invalid }: { text?: string; invalid: boolean }) {
  if (!text) return null;
  return (
    <Text slot="description" data-invalid={invalid || undefined} className={fieldDescription}>
      {text}
    </Text>
  );
}

const rootClass = 'group flex w-full flex-col gap-2';

// Clear and the Spinner sit with the chevron. The CloseButton is not the field's own button, so it
// is taken out of React Aria's Button context (which would make it open the list).
function Clear({ onClear }: { onClear: () => void }) {
  return (
    <ButtonContext.Provider value={null}>
      {/* Positioned, so it sits above the multi-select trigger's cover. */}
      <span className="relative flex">
        <CloseButton label="Clear" size="sm" onPress={onClear} />
      </span>
    </ButtonContext.Provider>
  );
}

function SingleClear() {
  const state = useContext(ComboBoxStateContext);
  if (!state || (state.inputValue === '' && state.selectedKey == null)) return null;
  return (
    <Clear
      onClear={() => {
        state.setSelectedKey(null);
        state.setInputValue('');
      }}
    />
  );
}

// Opens the list on a click even when the field already has focus (React Aria opens it on focus).
function SingleInput({ placeholder, size }: { placeholder?: string; size: FieldSize }) {
  const state = useContext(ComboBoxStateContext);
  return (
    <AriaInput
      placeholder={placeholder}
      onClick={() => {
        if (state && !state.isOpen) state.open(undefined, 'manual');
      }}
      className={cx(fieldInput, fieldTextSizes[size])}
    />
  );
}

function SingleSelect({
  size = 'md',
  validation = 'none',
  label,
  hideLabel = false,
  placeholder,
  description,
  optional = false,
  iconBefore: IconBefore,
  clearable = false,
  isLoading = false,
  isDisabled,
  value,
  defaultValue,
  onChange,
  children,
  isMulti: _isMulti,
  ...props
}: SingleSelectProps) {
  void _isMulti;
  const invalid = validation === 'error';
  const ref = useRef<HTMLDivElement>(null);
  useBusy(ref, isLoading);
  return (
    <ComboBox
      {...props}
      ref={ref}
      menuTrigger="focus"
      allowsEmptyCollection
      isDisabled={isDisabled}
      isInvalid={invalid}
      selectedKey={value}
      defaultSelectedKey={defaultValue}
      onSelectionChange={(key) => onChange?.(key)}
      className={rootClass}
    >
      <Heading label={label} optional={optional} hideLabel={hideLabel} size={size} />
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
          <SingleInput placeholder={placeholder} size={size} />
          {isLoading && <Spinner size="md" />}
          {clearable && !isDisabled && <SingleClear />}
          <AriaButton className="flex shrink-0 cursor-pointer items-center outline-none data-disabled:cursor-not-allowed">
            <Chevron />
          </AriaButton>
        </Group>
        <Description text={description} invalid={invalid} />
      </div>
      <OptionsList size={size} isLoading={isLoading}>
        {children}
      </OptionsList>
    </ComboBox>
  );
}

// The Tags of a multi-select field, or its placeholder. The Tags are display only: the field is a
// single button, so they can't be buttons themselves. Backspace removes the last one.
function MultiValue({ placeholder, size }: { placeholder?: string; size: FieldSize }) {
  const state = useContext(SelectStateContext);
  const items = state?.selectedItems ?? [];
  return (
    <SelectValue className="flex min-w-0 grow flex-wrap items-center gap-2 text-left">
      {() =>
        items.length === 0 ? (
          <span className={cx('text-neutral-subtlest', fieldTextSizes[size])}>{placeholder}</span>
        ) : (
          items.map((item) => (
            <TagBadge key={String(item.key)} variant="neutral" label={item.textValue} />
          ))
        )
      }
    </SelectValue>
  );
}

function MultiClear() {
  const state = useContext(SelectStateContext);
  if (!state || state.selectedItems.length === 0) return null;
  return <Clear onClear={() => state.setValue([])} />;
}

function MultiSelect({
  size = 'md',
  validation = 'none',
  label,
  hideLabel = false,
  placeholder,
  description,
  optional = false,
  iconBefore: IconBefore,
  clearable = false,
  isLoading = false,
  isDisabled,
  value,
  defaultValue,
  onChange,
  children,
  isMulti: _isMulti,
  ...props
}: MultiSelectProps) {
  void _isMulti;
  const invalid = validation === 'error';
  const ref = useRef<HTMLDivElement>(null);
  useBusy(ref, isLoading);
  return (
    <AriaSelect
      {...props}
      ref={ref}
      selectionMode="multiple"
      isDisabled={isDisabled}
      isInvalid={invalid}
      value={value}
      defaultValue={defaultValue}
      onChange={(keys) => onChange?.(keys)}
      className={rootClass}
    >
      <Heading label={label} optional={optional} hideLabel={hideLabel} size={size} />
      <div className="flex flex-col gap-1">
        <Group
          role="presentation"
          isDisabled={isDisabled}
          isInvalid={invalid}
          className={cx(fieldBox, multiBoxSizes[size])}
        >
          {IconBefore && (
            <IconBefore
              aria-hidden
              className="size-5 shrink-0 icon-neutral-subtle group-data-disabled:icon-neutral-disabled"
            />
          )}
          <MultiTrigger placeholder={placeholder} size={size} />
          {isLoading && <Spinner size="md" />}
          {clearable && !isDisabled && <MultiClear />}
          <Chevron />
        </Group>
        <Description text={description} invalid={invalid} />
      </div>
      <OptionsList size={size} isLoading={isLoading}>
        {children}
      </OptionsList>
    </AriaSelect>
  );
}

// The trigger covers the whole field (its ::after), so a click anywhere opens the list. The
// CloseButton is positioned above that cover. Backspace and Delete remove the last Tag.
function MultiTrigger({ placeholder, size }: { placeholder?: string; size: FieldSize }) {
  const state = useContext(SelectStateContext);
  return (
    <AriaButton
      onKeyDown={(e) => {
        if (!state || state.isOpen) return;
        if (e.key !== 'Backspace' && e.key !== 'Delete') return;
        const keys = state.selectedItems.map((item) => item.key);
        if (keys.length > 0) state.setValue(keys.slice(0, -1));
      }}
      className="flex min-w-0 grow cursor-pointer items-center outline-none after:absolute after:inset-0 data-disabled:cursor-not-allowed"
    >
      <MultiValue placeholder={placeholder} size={size} />
    </AriaButton>
  );
}

/**
 * Lets people choose from a list: one option (the field filters the list as they type), or several
 * with `isMulti`.
 */
export function Select(props: SelectProps) {
  return props.isMulti ? <MultiSelect {...props} /> : <SingleSelect {...props} />;
}
