import { ChevronDown } from 'lucide-react';
import {
  Button as AriaButton,
  Link as AriaLink,
  type ButtonProps as AriaButtonProps,
  type LinkProps as AriaLinkProps,
} from 'react-aria-components';
import { cx } from '../../utils/cx';

interface NavBarItemBase {
  /** The item's text. Figma's `✏️ label`. */
  label: string;
  /** sm (32px) is the NavBar's size. md (40px) is kept for larger bars. */
  size?: 'sm' | 'md';
  /** The current page. Sets aria-current="page". */
  isSelected?: boolean;
}

type Removed = 'children' | 'className' | 'style' | 'render' | 'isDisabled';

/** A link: an `<a>` with an `href`. */
export interface NavBarItemLinkProps
  extends NavBarItemBase, Omit<AriaLinkProps, Removed | 'aria-current'> {
  href: string;
  /** Off for a link. */
  iconAfter?: false;
}

/** An item that opens a Menu: a `<button>` with a chevron. Put it inside a React Aria `MenuTrigger`. */
export interface NavBarItemMenuProps
  extends NavBarItemBase, Omit<AriaButtonProps, Removed | 'aria-current'> {
  href?: never;
  /** On for an item that opens a Menu: shows a 16px chevron-down. */
  iconAfter: true;
}

export type NavBarItemProps = NavBarItemLinkProps | NavBarItemMenuProps;

// Transparent at rest, with the highlight fill on hover. The current page (aria-current="page") has
// no fill (the styles key off data-current, set with aria-current): its label and chevron turn highlight, and a 2px bar (SelectedIndicator) underlines it.
// The bar is an absolutely positioned ::after, so it takes no layout space: a zero-height box whose
// top border is the 2px (border-width-2), inset by the side padding and space-1 above the bottom.
// The label keeps its weight in every state, so nothing shifts. The ring sits on the edge.
const base =
  'group relative inline-flex shrink-0 cursor-pointer items-center outline-none body-sm-semibold ' +
  'text-neutral-subtle data-hovered:bg-highlight-subtlest-hover data-pressed:bg-highlight-subtlest-hover ' +
  'data-focus-visible:focus-ring-edge ' +
  'data-current:text-highlight-default ' +
  'data-current:data-hovered:text-highlight-hover data-current:data-pressed:text-highlight-hover ' +
  'after:pointer-events-none after:absolute after:bottom-1 after:hidden after:h-0 ' +
  'after:rounded-full after:border-t-2 after:border-highlight-default ' +
  'data-current:after:block ' +
  'data-current:data-hovered:after:border-highlight-hover ' +
  'data-current:data-pressed:after:border-highlight-hover';

const sizes = {
  sm: 'h-8 gap-1 rounded-sm px-2 after:inset-x-2',
  md: 'h-10 gap-2 rounded-md px-3 after:inset-x-3',
} as const;

export function NavBarItem(props: NavBarItemProps) {
  const { label, size = 'sm', isSelected = false, iconAfter, ...rest } = props;
  const className = cx(base, sizes[size]);
  const current = isSelected ? 'page' : undefined;

  if (!iconAfter) {
    const link = rest as Omit<NavBarItemLinkProps, keyof NavBarItemBase | 'iconAfter'>;
    return (
      <AriaLink
        {...link}
        aria-current={current}
        data-current={isSelected || undefined}
        className={className}
      >
        {label}
      </AriaLink>
    );
  }
  const button = rest as Omit<NavBarItemMenuProps, keyof NavBarItemBase | 'iconAfter'>;
  return (
    <AriaButton
      {...button}
      type="button"
      aria-current={current}
      data-current={isSelected || undefined}
      className={className}
    >
      {label}
      <ChevronDown
        aria-hidden="true"
        strokeWidth={2}
        className={cx(
          'size-4',
          isSelected
            ? 'icon-highlight-default group-data-hovered:icon-highlight-hover group-data-pressed:icon-highlight-hover'
            : 'icon-neutral-subtle',
        )}
      />
    </AriaButton>
  );
}
