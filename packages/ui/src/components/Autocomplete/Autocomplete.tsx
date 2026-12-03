import {
  Children,
  isValidElement,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { CircleExclamationPoint, Search } from 'lucide-react';
import {
  Autocomplete as AriaAutocomplete,
  Group,
  Input as AriaInput,
  Label,
  Menu as AriaMenu,
  Popover,
  SearchField,
  useFilter,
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
} from '../Input/field';
import { MenuHighlightContext, MenuKindContext, MenuSizeContext } from '../Menu/context';
import { menuPanel, menuRadii } from '../Menu/Menu';
import { MenuMessage } from '../MenuMessage/MenuMessage';
import { Spinner } from '../Spinner';
import { FieldMessage, useClearWhenValid, useFieldRules } from '../Input/validation';

export interface AutocompleteProps {
  /** md is 40px and lg is 48px. The text is 16px on phones and 14px from md (lg is always 16px). */
  size?: 'md' | 'lg';
  /** `error` shows a red border, a red StatusIcon and a red description, and sets `aria-invalid`. */
  validation?: 'none' | 'error';
  /** The visible label. Figma's `✏️ label`. */
  label: string;
  /** Hides the label visually but keeps it for screen readers. Figma's `showLabel`, turned round. */
  hideLabel?: boolean;
  placeholder?: string;
  /** Auxiliary text under the field. In error it is the message, in red. */
  description?: string;
  /** What to do when the field is in error, shown in red in place of the description: “Enter a search”. */
  errorMessage?: string;
  /** Adds “(optional)” after the label. Never together with `isRequired`. */
  optional?: boolean;
  /** An icon component. On by default, as the search icon; pass `null` to leave it out. */
  iconBefore?: IconComponent | null;
  /** Shows a CloseButton (sm) that clears the text once there is some. On by default. */
  clearable?: boolean;
  /** Shows a Spinner while suggestions load, sets `aria-busy`, and shows “Loading…” if there are none yet. */
  isLoading?: boolean;
  isDisabled?: boolean;
  /** Adds `aria-required` and validates on submit (React Aria form validation, inside a `Form`). Nothing is marked. */
  isRequired?: boolean;
  name?: string;
  /** The text, for a controlled Autocomplete. The text itself is the value. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called with the `id` of a suggestion when one is picked (its label becomes the text). */
  onSelect?: (id: Key) => void;
  'aria-label'?: string;
  /** The suggestions: MenuItems (with MenuSections) with an `id` each. */
  children: ReactNode;
}

// The label of the item with this id, found in the children (MenuItems, maybe in sections).
function labelOf(children: ReactNode, id: Key): string | undefined {
  for (const child of Children.toArray(children)) {
    if (!isValidElement(child)) continue;
    const el = child as ReactElement<{ id?: Key; label?: string; children?: ReactNode }>;
    if (el.props.id === id && typeof el.props.label === 'string') return el.props.label;
    const inner = labelOf(el.props.children, id);
    if (inner) return inner;
  }
  return undefined;
}

/**
 * A text field that suggests matches as people type. The text is the value: people can pick a
 * suggestion or keep their own.
 */
export function Autocomplete({
  size = 'md',
  validation = 'none',
  label,
  hideLabel = false,
  placeholder,
  description,
  errorMessage,
  optional = false,
  iconBefore = Search,
  clearable = true,
  isLoading = false,
  isDisabled,
  isRequired,
  value,
  defaultValue = '',
  onChange,
  onSelect,
  children,
  ...props
}: AutocompleteProps) {
  const forcedInvalid = validation === 'error';
  useFieldRules('Autocomplete', { isRequired, optional, errorMessage });
  const IconBefore = iconBefore;
  const [inner, setInner] = useState(defaultValue);
  const text = value ?? inner;
  const [isOpen, setOpen] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useClearWhenValid(inputRef);
  useBusy(rootRef, isLoading);
  const { contains } = useFilter({ sensitivity: 'base' });

  // Set while Esc is closing the suggestions, so the SearchField's own Esc (clear) is ignored. It is
  // cleared when that Esc comes back up, so a second press always clears the text, however fast.
  const closingOnEscape = useRef(false);

  const change = (next: string) => {
    if (next === '' && closingOnEscape.current) return;
    setInner(next);
    onChange?.(next);
    setOpen(next.length > 0);
  };

  // Esc closes the suggestions first. Only another Esc clears the text.
  const closeOnEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && isOpen) {
      e.stopPropagation();
      closingOnEscape.current = true;
      // Fallback only: a timer can run after the next key press, because the browser handles input first.
      setTimeout(() => (closingOnEscape.current = false), 0);
      setOpen(false);
    }
  };
  const doneClosing = (e: KeyboardEvent) => {
    if (e.key === 'Escape') closingOnEscape.current = false;
  };

  return (
    <AriaAutocomplete inputValue={text} onInputChange={change} filter={contains}>
      <SearchField
        {...props}
        ref={rootRef}
        isDisabled={isDisabled}
        isRequired={isRequired}
        validationBehavior="native"
        isInvalid={forcedInvalid || undefined}
        onClear={() => setOpen(false)}
        className="group flex w-full flex-col gap-2"
      >
        {({ isEmpty, isInvalid }) => {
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
              <div
                onKeyDownCapture={closeOnEscape}
                onKeyUpCapture={doneClosing}
                className="flex flex-col gap-1"
              >
                <Group
                  ref={fieldRef}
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
                  {isLoading && <Spinner size="md" />}
                  {invalid && (
                    <CircleExclamationPoint
                      aria-hidden
                      className="size-5 shrink-0 icon-danger-default"
                    />
                  )}
                  {clearable && !isEmpty && <CloseButton label="Clear" size="sm" />}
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
      </SearchField>
      <Popover
        triggerRef={fieldRef}
        isOpen={isOpen && !isDisabled}
        onOpenChange={setOpen}
        isNonModal
        placement="bottom start"
        offset={8}
        className="z-popover flex popover-trigger-width flex-col"
      >
        <MenuSizeContext.Provider value={size}>
          <MenuKindContext.Provider value="menu">
            <MenuHighlightContext.Provider value={text}>
              <AriaMenu
                aria-label="Suggestions"
                onAction={(id) => {
                  const picked = labelOf(children, id);
                  if (picked !== undefined) change(picked);
                  setOpen(false);
                  onSelect?.(id);
                }}
                renderEmptyState={() => <MenuMessage variant={isLoading ? 'loading' : 'empty'} />}
                className={cx(menuPanel, menuRadii[size], 'min-h-0 overflow-y-auto')}
              >
                {children}
              </AriaMenu>
            </MenuHighlightContext.Provider>
          </MenuKindContext.Provider>
        </MenuSizeContext.Provider>
      </Popover>
    </AriaAutocomplete>
  );
}
