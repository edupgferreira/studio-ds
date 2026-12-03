import { createContext, useContext } from 'react';

export type MenuSize = 'sm' | 'md' | 'lg';

// The Menu's size, for the MenuItems and MenuMessage inside it: Figma says to use items of the
// same size as the Menu, so they take it from here unless a `size` is given.
export const MenuSizeContext = createContext<MenuSize>('md');

export function useMenuSize(): MenuSize {
  return useContext(MenuSizeContext);
}

// Which React Aria pattern the MenuItems are in: a `Menu` of actions, or a `ListBox` of options
// (the list of a Select or Autocomplete). They look the same; MenuItem renders the matching item.
export type MenuKind = 'menu' | 'listbox';
export const MenuKindContext = createContext<MenuKind>('menu');

// The text typed into an Autocomplete: the part of each label that matches it is semibold.
export const MenuHighlightContext = createContext('');
