import { type ReactNode, type RefObject } from 'react';
import { ChevronDown } from 'lucide-react';
import { ListBox, Popover } from 'react-aria-components';
import { cx } from '../../utils/cx';
import { MenuKindContext, MenuSizeContext, type MenuSize } from '../Menu/context';
import { menuPanel, menuRadii } from '../Menu/Menu';
import { MenuMessage } from '../MenuMessage/MenuMessage';

// The options list of a Select or Autocomplete: a Menu look on a React Aria ListBox, in a popover
// as wide as the field, 8px (space-2) below it and above overlays (z-popover). The MenuItems in
// it become ListBoxItems. With nothing to show it shows a MenuMessage (loading, or empty).
export function OptionsList({
  size,
  isLoading,
  triggerRef,
  children,
}: {
  size: MenuSize;
  isLoading: boolean;
  /** Where the list anchors, and how wide it is. By default the field's trigger button. */
  triggerRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  return (
    <Popover
      triggerRef={triggerRef}
      offset={8}
      className="z-popover flex popover-trigger-width flex-col"
    >
      <MenuSizeContext.Provider value={size}>
        <MenuKindContext.Provider value="listbox">
          <ListBox
            renderEmptyState={() => <MenuMessage variant={isLoading ? 'loading' : 'empty'} />}
            className={cx(menuPanel, menuRadii[size], 'min-h-0 overflow-y-auto')}
          >
            {children}
          </ListBox>
        </MenuKindContext.Provider>
      </MenuSizeContext.Provider>
    </Popover>
  );
}

// The chevron turns up while the list is open (the root has data-open).
export function Chevron() {
  return (
    <ChevronDown
      aria-hidden
      className="size-5 shrink-0 icon-neutral-subtle group-data-disabled:icon-neutral-disabled group-data-open:rotate-180 motion-safe:transition-transform motion-safe:duration-fast motion-safe:ease-standard"
    />
  );
}
