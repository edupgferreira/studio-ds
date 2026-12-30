import { ChevronDown } from 'lucide-react';
import {
  Button as AriaButton,
  Link as AriaLink,
  type ButtonProps as AriaButtonProps,
  type LinkProps as AriaLinkProps,
} from 'react-aria-components';
import { useBarSize } from '../../utils/barSize';
import { cx } from '../../utils/cx';

interface NavBarItemBase {
  /** The item's text. Figma's `✏️ label`. */
  label: string;
  /** sm (32px, the default) or md (40px). In a NavBar the bar's size is the default. */
  size?: 'sm' | 'md';
  /**
   * The current page or section. Sets aria-current: "location" for a link with a hash (a section of
   * a page), otherwise "page".
   */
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

// No fill in any state. A 2px bar (SelectedIndicator) underlines the current page or section
// (data-current, set with aria-current), and any item while it is hovered or pressed, where the bar is
// Border/Highlight/Hover. The bar is the only coloured part and fades at duration-fast. The current
// page's label and chevron are one step stronger (neutral default, in every state); hover leaves
// them alone. The bar is an absolutely positioned ::after, so it takes no layout space: a filled
// capsule `border-width-2` tall (indicator-bar), inset by the side padding and space-1 above the
// bottom. The label keeps its weight in every state, so nothing shifts. The ring sits on the edge.
const base =
  'group relative inline-flex shrink-0 cursor-pointer items-center outline-none body-sm-semibold ' +
  'text-neutral-subtle data-focus-visible:focus-ring-edge data-current:text-neutral-default ' +
  'after:pointer-events-none after:absolute after:bottom-1 after:opacity-0 after:indicator-bar ' +
  'after:hover-fade data-hovered:after:opacity-100 data-pressed:after:opacity-100 data-current:after:opacity-100 ' +
  'data-hovered:after:indicator-bar-hover data-pressed:after:indicator-bar-hover';

const sizes = {
  sm: 'h-8 gap-1 rounded-sm px-2 after:inset-x-2',
  md: 'h-10 gap-2 rounded-md px-3 after:inset-x-3',
} as const;

export function NavBarItem(props: NavBarItemProps) {
  const { label, size: sizeProp, isSelected = false, iconAfter, ...rest } = props;
  // In a NavBar the bar's size is the default (decision 082); `size` wins.
  const barSize = useBarSize();
  const size = sizeProp ?? barSize ?? 'sm';
  const className = cx(base, sizes[size]);
  const isSection = typeof rest.href === 'string' && rest.href.includes('#');
  const current = !isSelected ? undefined : isSection ? 'location' : 'page';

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
        className={cx('size-4', isSelected ? 'icon-neutral-default' : 'icon-neutral-subtle')}
      />
    </AriaButton>
  );
}
