import { createContext, useContext } from 'react';

export type MenuSize = 'sm' | 'md' | 'lg';

// The Menu's size, for the MenuItems and MenuMessage inside it: Figma says to use items of the
// same size as the Menu, so they take it from here unless a `size` is given.
export const MenuSizeContext = createContext<MenuSize>('md');

export function useMenuSize(): MenuSize {
  return useContext(MenuSizeContext);
}
