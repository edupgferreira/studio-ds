import { useSyncExternalStore } from 'react';

// True from the lg breakpoint up. The width comes from the Breakpoint token (--breakpoint-lg), read
// from the page, so there is no second copy of 1024px in code.
function query(): string | null {
  if (typeof document === 'undefined') return null;
  const lg = getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-lg').trim();
  return lg ? `(min-width: ${lg})` : null;
}

function subscribe(onChange: () => void) {
  const q = query();
  if (!q) return () => {};
  const list = window.matchMedia(q);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

function snapshot() {
  const q = query();
  return q ? window.matchMedia(q).matches : false;
}

/** Whether the screen is at least as wide as the lg breakpoint. */
export function useFromLg(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
