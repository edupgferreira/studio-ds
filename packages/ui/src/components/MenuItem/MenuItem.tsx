import { useContext } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import {
  ListBoxItem,
  MenuItem as AriaMenuItem,
  MenuSection as AriaMenuSection,
  type MenuSectionProps,
  type MenuItemProps as AriaMenuItemProps,
} from 'react-aria-components';
import { cx } from '../../utils/cx';
import type { IconComponent } from '../../utils/icon';
import { MenuHighlightContext, MenuKindContext, useMenuSize, type MenuSize } from '../Menu/context';
import { choiceBoxBase, choiceFilled, choiceFilledDisabled } from '../Choice/choice';
import { TagBadge } from '../Tag/Tag';

export interface MenuItemProps extends Pick<
  AriaMenuItemProps,
  'id' | 'onAction' | 'href' | 'hrefLang' | 'target' | 'rel' | 'isDisabled' | 'textValue'
> {
  /** The item's text. Figma's `✏️ label`. It is also the typeahead text unless `textValue` is set. */
  label: string;
  /** Takes the Menu's size when left out. Use the same size as the Menu. */
  size?: MenuSize;
  /** `danger` is for destructive actions, and only goes with an item that has no selection. */
  variant?: 'default' | 'danger';
  /** A few words under the label. */
  description?: string;
  /** The keyboard shortcut, for example ⌘E. Shown at the end, for people who use it. */
  shortcut?: string;
  /** The text of a Tag (the `new` variant) at the end of the item. */
  tag?: string;
  /** An icon component, for example a lucide-react icon. It is decorative (aria-hidden). */
  iconBefore?: IconComponent;
  /**
   * An icon component after the label, with the size and colour of `iconBefore`. The label pushes it
   * to the end of the row, before the Tag, shortcut and check. It is decorative (aria-hidden). Not
   * for an item with a submenu, which already ends with a chevron.
   */
  iconAfter?: IconComponent;
  /**
   * Shows the trailing check on the selected item of a checked list (a Select's options, a single
   * selection Menu), and keeps its space on the others. Off: the Highlight fill and the semibold
   * label alone mark the choice, with no check and no space for one. `aria-selected` is the same.
   */
  showCheck?: boolean;
}

// Min-height size-lg, size-xl or size-2xl, the padding to match, and the text style. The radius is
// the Menu's minus its 8px padding, so the corners nest: radius-xs for sm and md, radius-sm for lg.
const sizes = {
  sm: {
    box: 'min-h-8 rounded-xs py-1 field-md-regular',
    semibold: 'field-md-semibold',
    description: 'body-xs-regular',
    icon: 'size-4',
  },
  md: {
    box: 'min-h-10 rounded-xs py-2 field-md-regular',
    semibold: 'field-md-semibold',
    description: 'body-xs-regular',
    icon: 'size-5',
  },
  lg: {
    box: 'min-h-12 rounded-sm py-3 body-md-regular',
    semibold: 'body-md-semibold',
    description: 'body-sm-regular',
    icon: 'size-5',
  },
} as const;

const base = 'flex w-full cursor-default items-center gap-2 px-3 outline-none';

// Hover is also the keyboard-active item (React Aria moves focus to the item under the pointer
// too), so both use the same fill. A selected item keeps its own fill on hover, so the fill
// replaces the hover one instead of adding to it.
const looks = {
  default:
    'text-neutral-default data-hovered:bg-neutral-base-hover data-focused:bg-neutral-base-hover',
  danger:
    'text-danger-default data-hovered:bg-danger-subtlest data-hovered:text-danger-hover ' +
    'data-focused:bg-danger-subtlest data-focused:text-danger-hover',
  selected: 'bg-highlight-subtle text-neutral-default',
  disabled: 'text-neutral-disabled',
} as const;

// The label with the first match of the typed text (Autocomplete) in semibold.
function Highlighted({ label, match }: { label: string; match: string }) {
  const at = match ? label.toLowerCase().indexOf(match.toLowerCase()) : -1;
  if (at < 0) return <>{label}</>;
  const end = at + match.length;
  return (
    <>
      {label.slice(0, at)}
      <span className="font-semibold">{label.slice(at, end)}</span>
      {label.slice(end)}
    </>
  );
}

export function MenuItem({
  label,
  size,
  variant = 'default',
  description,
  shortcut,
  tag,
  iconBefore: IconBefore,
  iconAfter: IconAfter,
  showCheck = false,
  textValue,
  hrefLang,
  ...props
}: MenuItemProps) {
  const menuSize = useMenuSize();
  // In a Select's or Autocomplete's list the item is a ListBoxItem, with the same look.
  const kind = useContext(MenuKindContext);
  const match = useContext(MenuHighlightContext);
  const Item = (kind === 'listbox' ? ListBoxItem : AriaMenuItem) as typeof AriaMenuItem;
  // One choice (`selection=check`): a fill and a semibold label. Several (`selection=checkbox`, a
  // Select with isMulti or a Menu with selectionMode multiple): a leading Checkbox, no fill.
  const isChecked = (selectionMode: string) => selectionMode === 'single';
  const isCheckbox = (selectionMode: string) => selectionMode === 'multiple';
  const s = sizes[size ?? menuSize];
  return (
    <Item
      {...props}
      // React Aria doesn't render hreflang on a link item, so it is handed on as data. The NavBar's
      // menu sets the attribute from it.
      data-hreflang={hrefLang}
      textValue={textValue ?? label}
      className={({ isSelected, isDisabled, selectionMode }) =>
        cx(
          base,
          s.box,
          isDisabled
            ? looks.disabled
            : isChecked(selectionMode) && isSelected
              ? looks.selected
              : looks[variant],
        )
      }
    >
      {({ isSelected, isDisabled, selectionMode, hasSubmenu }) => {
        const isMarked = isChecked(selectionMode);
        const hasCheck = isMarked && showCheck;
        return (
          <>
            {isCheckbox(selectionMode) && (
              // Decorative: aria-selected (or aria-checked) on the item carries the state.
              <span
                aria-hidden
                data-filled={isSelected || undefined}
                data-disabled={isDisabled || undefined}
                className={cx(
                  choiceBoxBase,
                  (size ?? menuSize) === 'lg'
                    ? 'size-5 rounded-xs before:rounded-xs'
                    : 'size-4 rounded-xs before:rounded-xs',
                  choiceFilled.default,
                  choiceFilledDisabled,
                )}
              >
                {isSelected && (
                  <Check
                    aria-hidden
                    strokeWidth={2}
                    className={cx(
                      'relative',
                      (size ?? menuSize) === 'lg' ? 'size-5' : 'size-4',
                      isDisabled ? 'icon-neutral-disabled' : 'icon-neutral-inverse',
                    )}
                  />
                )}
              </span>
            )}
            {IconBefore && (
              <IconBefore
                aria-hidden
                className={cx(
                  s.icon,
                  'shrink-0',
                  isDisabled
                    ? 'icon-neutral-disabled'
                    : variant === 'danger'
                      ? 'icon-danger-default'
                      : 'icon-neutral-default',
                )}
              />
            )}
            <span className="flex min-w-0 grow flex-col">
              <span className={cx(isMarked && isSelected && s.semibold)}>
                <Highlighted label={label} match={match} />
              </span>
              {description && (
                <span
                  className={cx(
                    s.description,
                    isDisabled ? 'text-neutral-disabled' : 'text-neutral-subtle',
                  )}
                >
                  {description}
                </span>
              )}
            </span>
            {IconAfter && !hasSubmenu && (
              <IconAfter
                aria-hidden
                className={cx(
                  s.icon,
                  'shrink-0',
                  isDisabled
                    ? 'icon-neutral-disabled'
                    : variant === 'danger'
                      ? 'icon-danger-default'
                      : 'icon-neutral-default',
                )}
              />
            )}
            {tag && <TagBadge label={tag} />}
            {shortcut && (
              <kbd
                className={cx(
                  'body-xs-regular',
                  isDisabled ? 'text-neutral-disabled' : 'text-neutral-subtlest',
                )}
              >
                {shortcut}
              </kbd>
            )}
            {hasSubmenu && (
              <ChevronRight
                aria-hidden="true"
                strokeWidth={2}
                className="size-5 shrink-0 icon-neutral-subtle"
              />
            )}
            {hasCheck && (
              <Check
                aria-hidden="true"
                strokeWidth={2}
                // Unselected items keep the check's space so the labels line up.
                className={cx(
                  s.icon,
                  'shrink-0',
                  isSelected
                    ? isDisabled
                      ? 'icon-neutral-disabled'
                      : 'icon-neutral-default'
                    : 'opacity-0',
                )}
              />
            )}
          </>
        );
      }}
    </Item>
  );
}

/**
 * Groups MenuItems under a MenuSectionHeader: React Aria's `MenuSection`, with the same 4px
 * (`space-1`) between its header and items as the Menu has between its items.
 */
export function MenuSection(props: MenuSectionProps<object>) {
  return <AriaMenuSection {...props} className="flex flex-col gap-1" />;
}
