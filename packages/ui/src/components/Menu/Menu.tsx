import { useRef, type ReactNode } from 'react';
import { Menu as AriaMenu, Popover, type MenuProps as AriaMenuProps } from 'react-aria-components';
import { cx } from '../../utils/cx';
import { useBusy } from '../../utils/useBusy';
import { MenuSizeContext, type MenuSize } from './context';

export interface MenuProps extends Pick<
  AriaMenuProps<object>,
  | 'aria-label'
  | 'aria-labelledby'
  | 'onAction'
  | 'selectionMode'
  | 'selectedKeys'
  | 'defaultSelectedKeys'
  | 'onSelectionChange'
  | 'disabledKeys'
  | 'renderEmptyState'
> {
  /** Sets the radius to match the trigger: sm radius-sm, md radius-md, lg radius-lg. Use MenuItems of the same size. */
  size?: MenuSize;
  /** The MenuItems, with MenuSections, Dividers and a MenuMessage. */
  children: ReactNode;
  /** Sets aria-busy while the list is loading. Show the Spinner with a MenuMessage. */
  isLoading?: boolean;
}

// Surface/Overlay, a 1px Border/Neutral/Subtle line drawn inside by ::before (so the 8px padding
// is measured from the outer edge, as in Figma), 8px padding and the medium shadow. The radius
// follows the size, on the box and on its line.
export const menuPanel =
  'relative flex flex-col gap-1 bg-overlay p-2 shadow-md outline-none ' +
  'before:pointer-events-none before:absolute before:inset-0 before:border before:border-neutral-subtle';

export const menuRadii = {
  sm: 'rounded-sm before:rounded-sm',
  md: 'rounded-md before:rounded-md',
  lg: 'rounded-lg before:rounded-lg',
} as const;

// A Menu opens 8px (space-2) below its trigger, so the trigger's focus halo never touches it.
const popoverOffset = 8;

/**
 * The Menu's look without the popover. Menu uses it, and so do the docs, to show a menu on the page.
 * @internal
 */
export function MenuPanel({ size = 'md', isLoading = false, children, ...props }: MenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  useBusy(ref, isLoading);
  return (
    <MenuSizeContext.Provider value={size}>
      <AriaMenu ref={ref} {...props} className={cx(menuPanel, menuRadii[size])}>
        {children}
      </AriaMenu>
    </MenuSizeContext.Provider>
  );
}

/**
 * A floating list of actions. Put it inside React Aria's `MenuTrigger`, after the trigger (a
 * Button, IconButton or NavBarItem).
 */
export function Menu(props: MenuProps) {
  return (
    <Popover offset={popoverOffset} className="z-popover">
      <MenuPanel {...props} />
    </Popover>
  );
}
