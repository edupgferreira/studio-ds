import { useEffect, useRef, useState } from 'react';

/** The glow rests in three places: where Figma draws it (0), then 1 and 2. */
const PLACES = 3;

/** A time token in milliseconds. The build can write 3000ms as 3s, so both are read. */
function milliseconds(element: Element, token: string) {
  const value = getComputedStyle(element).getPropertyValue(token).trim();
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
}

/** Stillness between glides, in ms. The owner's choice for the portfolio, so it isn't a token. */
const REST = 1000;

/**
 * The decorative glow behind the hero (Figma: Hero Background / 02 Glow). While any of it is on
 * screen it glides from place to place: each glide is `duration-ambient` long, then it rests for a
 * second before the next. Scrolled off, it finishes the glide it's on and stays there until it comes
 * back. Under Reduce motion it doesn't move.
 *
 * The owner's choice for the portfolio, in place of decision 088's single glide and rest. Motion
 * that runs for more than five seconds has no pause control here (WCAG 2.2.2).
 */
export function HeroBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Checked here too: under Reduce motion `duration-ambient` is very short, so the loop must
    // not run at all.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isOnScreen = false;
    let endsAt = 0;
    let timer: number | undefined;
    const glide = () => {
      const duration = milliseconds(element, '--duration-ambient');
      // When the next glide may start: this one, then the rest.
      endsAt = performance.now() + duration + REST;
      setPlace((current) => (current + 1) % PLACES);
      timer = window.setTimeout(glide, duration + REST);
    };
    // Starts or stops the loop. A glide that's still running is never cut short.
    const update = () => {
      window.clearTimeout(timer);
      if (isOnScreen && !reduced.matches) {
        timer = window.setTimeout(glide, Math.max(0, endsAt - performance.now()));
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      isOnScreen = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    reduced.addEventListener('change', update);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      reduced.removeEventListener('change', update);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" data-place={place} className="hero-background">
      <div className="hero-glow hero-glow-soft" />
      <div className="hero-glow hero-glow-accent" />
      <div className="hero-glow hero-glow-highlight" />
    </div>
  );
}
