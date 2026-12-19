import { createContext, useContext } from 'react';

/** The one control size of a bar (the NavBar's `size`). */
export type BarSize = 'sm' | 'md';

/**
 * The size the NavBar hands down from lg, so the NavBarItems, LanguageButton, Buttons and
 * IconButtons in the bar share one height without each repeating `size`. Button, IconButton and
 * NavBarItem read it as their default; a `size` set on the component itself wins. Outside a NavBar
 * (and below lg, where the NavBar doesn't provide it) it is undefined and nothing changes.
 */
export const BarSizeContext = createContext<BarSize | undefined>(undefined);

export function useBarSize(): BarSize | undefined {
  return useContext(BarSizeContext);
}
