import { useEffect, useState } from 'react';

// How long the page must stand still before a pressed link's scroll counts as arrived, where the
// browser has no `scrollend` (and when the press moves nothing, so no event comes at all).
const SETTLE_MS = 200;

// The keys that scroll a page: pressing one takes over from a link's scroll.
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

// Where a section stops when a link scrolls to it: its scroll margin (the bar's height) and the
// page's scroll padding, if any.
function stopOf(section: Element) {
  const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  return margin + padding;
}

// Positions can be a fraction of a pixel off.
const hasPassed = (section: Element) => section.getBoundingClientRect().top <= stopOf(section) + 1;

function isAtBottom() {
  const { scrollHeight } = document.documentElement;
  return window.scrollY > 0 && window.scrollY + window.innerHeight >= scrollHeight - 1;
}

// The id in a link to this same page, or null for any other link.
function hashOnThisPage(link: HTMLAnchorElement) {
  const url = new URL(link.href, window.location.href);
  const here = new URL(window.location.href);
  if (url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search)
    return null;
  return url.hash ? decodeURIComponent(url.hash.slice(1)) : null;
}

/**
 * The section in view on a one-page site, for the NavBar's selected link. Pass the section ids in
 * page order; it returns the id of the current one, or null at the top of the page.
 *
 * Give each section a scroll margin of the bar's height (`scroll-mt-14 lg:scroll-mt-16`): a section
 * is current once its top has passed that line. At the very bottom the last section is current,
 * even if it is too short to get there. After a link to a section is pressed, the value holds while
 * the page scrolls and changes once, on arrival, so the links in between never light up. It never
 * changes the address or the history.
 */
export function useCurrentSection(ids: readonly string[]): string | null {
  const [current, setCurrent] = useState<string | null>(null);
  const key = ids.join('\n');

  useEffect(() => {
    const order = key ? key.split('\n') : [];
    // The pressed section, while the page is on its way to it.
    let target: string | null = null;
    // The pressed section once arrived, and where: it stays until the page moves again. It may sit
    // too near the end to reach the bar.
    let held: { id: string; y: number } | null = null;
    let timer: number | undefined;

    const inView = () => {
      if (held && Math.abs(window.scrollY - held.y) < 2) return held.id;
      held = null;
      const sections = order.flatMap((id) => document.getElementById(id) ?? []);
      if (isAtBottom()) return sections.at(-1)?.id ?? null;
      return sections.filter(hasPassed).at(-1)?.id ?? null;
    };
    const follow = () => setCurrent(inView());

    const stopWaiting = () => {
      target = null;
      window.clearTimeout(timer);
    };
    const hasArrived = () => {
      const section = target && document.getElementById(target);
      if (!section) return false;
      const offset = section.getBoundingClientRect().top - stopOf(section);
      return Math.abs(offset) <= 1 || (offset > 0 && isAtBottom());
    };
    const settle = () => {
      if (target && hasArrived()) held = { id: target, y: window.scrollY };
      stopWaiting();
      follow();
    };
    const wait = (id: string) => {
      held = null;
      target = id;
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, SETTLE_MS);
    };

    const onScroll = () => {
      if (!target) return follow();
      window.clearTimeout(timer);
      timer = window.setTimeout(settle, SETTLE_MS);
    };
    // A scrollend can belong to an earlier scroll that the press cut short, so check the place.
    const onScrollEnd = () => {
      if (target && hasArrived()) settle();
    };
    let hasTakenOver = false;
    let isGone = false;

    // The reader takes over: follow the page again.
    const takeOver = () => {
      hasTakenOver = true;
      held = null;
      if (!target) return;
      stopWaiting();
      follow();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.has(event.key)) takeOver();
    };
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      const link = (event.target as Element).closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== '_self')) return;
      const id = hashOnThisPage(link);
      if (id === null) return;
      hasTakenOver = true;
      if (order.includes(id)) wait(id);
      else takeOver();
    };
    // Back, forward and an address typed by hand.
    const onHashChange = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (order.includes(id) && target !== id && held?.id !== id) wait(id);
    };

    // A page loaded with a section in its address. The browser may scroll there too early: before
    // a page rendered by script has the section, or before the web fonts have set its height. So the
    // section is lined up again once both are in, unless the reader has moved by then. A reload or a
    // step back keeps the place the browser restores.
    const loaded = decodeURIComponent(window.location.hash.slice(1));
    const [entry] = window.performance.getEntriesByType('navigation');
    const kind = (entry as PerformanceNavigationTiming | undefined)?.type;
    const align = () => {
      const section = document.getElementById(loaded);
      if (isGone || hasTakenOver || !section) return;
      wait(loaded);
      section.scrollIntoView({ behavior: 'instant' });
    };
    const whenLoaded = () => {
      // Reading a height lays the page out, which asks for the fonts it needs.
      void document.body.offsetHeight;
      void document.fonts.ready.then(align);
    };
    if (order.includes(loaded)) {
      wait(loaded);
      if (kind !== 'reload' && kind !== 'back_forward') {
        if (document.readyState === 'complete') whenLoaded();
        else window.addEventListener('load', whenLoaded, { once: true });
      }
    } else follow();

    // Capture: before the browser starts to scroll, and even if something stops the event.
    document.addEventListener('click', onClick, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', onScrollEnd);
    window.addEventListener('wheel', takeOver, { passive: true });
    window.addEventListener('touchstart', takeOver, { passive: true });
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('resize', onScroll);
    return () => {
      isGone = true;
      window.removeEventListener('load', whenLoaded);
      window.clearTimeout(timer);
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', onScrollEnd);
      window.removeEventListener('wheel', takeOver);
      window.removeEventListener('touchstart', takeOver);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('resize', onScroll);
    };
  }, [key]);

  return current;
}
