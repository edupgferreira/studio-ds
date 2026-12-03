import { useSyncExternalStore } from 'react';

// True below the md breakpoint. The width comes from the Breakpoint token (--breakpoint-md), read
// from the page, so there is no second copy of 768px in code.
function query(): string | null {
  if (typeof document === 'undefined') return null;
  const md = getComputedStyle(document.documentElement).getPropertyValue('--breakpoint-md').trim();
  return md ? `(min-width: ${md})` : null;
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
  return q ? !window.matchMedia(q).matches : false;
}

/** Whether the screen is narrower than the md breakpoint (phones). */
export function useBelowMd(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
