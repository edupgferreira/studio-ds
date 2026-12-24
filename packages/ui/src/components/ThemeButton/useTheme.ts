import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

/** Where the visitor's choice is stored. */
export const themeStorageKey = 'theme';

const dark = '(prefers-color-scheme: dark)';

const systemTheme = (): Theme => (window.matchMedia(dark).matches ? 'dark' : 'light');

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(themeStorageKey);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

// Everything changes at once: hover fades are off while the theme switches (hover-fade.css).
const apply = (theme: Theme) => {
  const html = document.documentElement;
  html.setAttribute('data-theme-switching', '');
  html.setAttribute('data-theme', theme);
  void html.offsetHeight; // applies the new colours now, before the fades come back
  html.removeAttribute('data-theme-switching');
};

// The theme is whatever <html data-theme> says, so anything that sets it (the toolbar in Storybook,
// another tab's script) keeps every button in step.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

const snapshot = (): Theme =>
  document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

/**
 * The theme of the page: Light or Dark, set as `data-theme` on `<html>`. On a first visit it follows
 * `prefers-color-scheme` (and keeps following it while the system changes); once the visitor chooses,
 * the choice is stored in `localStorage` and wins.
 */
export function useTheme(): { theme: Theme; setTheme: (theme: Theme) => void; toggle: () => void } {
  const theme = useSyncExternalStore(subscribe, snapshot, () => 'light' as Theme);

  useEffect(() => {
    apply(storedTheme() ?? systemTheme());
    const list = window.matchMedia(dark);
    const onChange = () => {
      if (!storedTheme()) apply(systemTheme());
    };
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    try {
      localStorage.setItem(themeStorageKey, next);
    } catch {
      // Storage can be blocked: the theme still switches, it just isn't remembered.
    }
    apply(next);
  }, []);

  const toggle = useCallback(() => setTheme(snapshot() === 'dark' ? 'light' : 'dark'), [setTheme]);

  return { theme, setTheme, toggle };
}
