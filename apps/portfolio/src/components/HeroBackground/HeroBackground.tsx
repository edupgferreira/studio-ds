import { useEffect, useRef, useState } from 'react';

/** The glow rests in three places: where Figma draws it (0), then 1 and 2. */
const PLACES = 3;

/** A time token in milliseconds. The build can write 3000ms as 3s, so both are read. */
function milliseconds(element: Element, token: string) {
  const value = getComputedStyle(element).getPropertyValue(token).trim();
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
}

/**
 * The decorative glow behind the hero (Figma: Hero Background / 02 Glow). It glides once to its
 * next place over `duration-ambient` as the page opens, then rests. It glides again when the hero
 * leaves the screen and comes back, but only after resting for `delay-ambient`, so two glides
 * never run together. Under Reduce motion it doesn't move.
 */
export function HeroBackground() {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let isAway = true;
    let restedAt = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry) return;
      if (entry.isIntersecting && isAway && performance.now() >= restedAt) {
        restedAt =
          performance.now() +
          milliseconds(element, '--duration-ambient') +
          milliseconds(element, '--delay-ambient');
        setPlace((current) => (current + 1) % PLACES);
      }
      isAway = !entry.isIntersecting;
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" data-place={place} className="hero-background">
      <div className="hero-glow hero-glow-soft" />
      <div className="hero-glow hero-glow-accent" />
      <div className="hero-glow hero-glow-highlight" />
    </div>
  );
}
