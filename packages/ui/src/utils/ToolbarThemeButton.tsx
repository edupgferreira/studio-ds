import { createContext, useContext, type ReactElement } from 'react';
import { useGlobals } from 'storybook/preview-api';
import { ThemeButton, type Theme, type ThemeButtonProps } from '../components/ThemeButton';

// For the stories: wires the ThemeButton to Storybook's toolbar theme (the `theme` global), so
// pressing it switches Light and Dark and the toolbar stays in step. Storybook's hooks only work in
// a decorator, so the decorator reads the global and hands it down in a context.
const ToolbarTheme = createContext<{ theme: Theme; setTheme: (theme: Theme) => void } | null>(null);

/** A decorator: add it to a story file's `decorators` to use `ToolbarThemeButton` in its stories. */
export function ToolbarThemeProvider(Story: () => ReactElement) {
  const [globals, updateGlobals] = useGlobals();
  const theme: Theme = globals.theme === 'dark' ? 'dark' : 'light';
  return (
    <ToolbarTheme.Provider value={{ theme, setTheme: (next) => updateGlobals({ theme: next }) }}>
      <Story />
    </ToolbarTheme.Provider>
  );
}

/** A ThemeButton controlled by the toolbar theme. Needs `ToolbarThemeProvider`. */
export function ToolbarThemeButton(props: Omit<ThemeButtonProps, 'theme' | 'onThemeChange'>) {
  const toolbar = useContext(ToolbarTheme);
  return (
    <ThemeButton {...props} theme={toolbar?.theme ?? 'light'} onThemeChange={toolbar?.setTheme} />
  );
}
