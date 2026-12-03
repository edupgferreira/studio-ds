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

// Transparent at rest. Hover and selected use the highlight fills, and selected keeps its fill on
// hover. The chevron follows the label (subtle, default when selected). The label keeps its weight in every state, so nothing shifts. The ring sits on the edge.
const base =
  'inline-flex shrink-0 cursor-pointer items-center outline-none body-sm-semibold ' +
  'data-focus-visible:focus-ring-edge';

const sizes = {
  sm: 'h-8 gap-1 rounded-sm px-2',
  md: 'h-10 gap-2 rounded-md px-3',
} as const;

const looks = {
  default:
    'text-neutral-subtle data-hovered:bg-highlight-subtlest-hover data-pressed:bg-highlight-subtlest-hover',
  selected: 'bg-highlight-selected text-neutral-default',
} as const;

export function NavBarItem(props: NavBarItemProps) {
  const { label, size = 'sm', isSelected = false, iconAfter, ...rest } = props;
  const className = cx(base, sizes[size], isSelected ? looks.selected : looks.default);
  const current = isSelected ? 'page' : undefined;

  if (!iconAfter) {
    const link = rest as Omit<NavBarItemLinkProps, keyof NavBarItemBase | 'iconAfter'>;
    return (
      <AriaLink {...link} aria-current={current} className={className}>
        {label}
      </AriaLink>
    );
  }
  const button = rest as Omit<NavBarItemMenuProps, keyof NavBarItemBase | 'iconAfter'>;
  return (
    <AriaButton {...button} type="button" aria-current={current} className={className}>
      {label}
      <ChevronDown
        aria-hidden="true"
        strokeWidth={2}
        className={cx('size-4', isSelected ? 'icon-neutral-default' : 'icon-neutral-subtle')}
      />
    </AriaButton>
  );
}
