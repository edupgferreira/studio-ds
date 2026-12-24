import { cx } from '../../utils/cx';
// The three paths of the mark, shared with the favicon and app icons (scripts/icons/build.mjs).
import MARK from './mark.json';

export interface LogoProps {
  /** md 24px, lg 32px, xl 40px, 2xl 48px, 4xl 64px. */
  size?: 'md' | 'lg' | 'xl' | '2xl' | '4xl';
  /**
   * The accessible name, for a Logo that stands alone. Leave it out when a link or button around
   * it already has a name ("Home"): the Logo is then hidden from screen readers.
   */
  label?: string;
}

// A tile in Background/Neutral/Strong with the mark in Icon/Neutral/Inverse, so both flip in Dark.
// The radius steps up with the size, as in Figma.
const sizes = {
  md: 'size-6 rounded-xs',
  lg: 'size-8 rounded-xs',
  xl: 'size-10 rounded-sm',
  '2xl': 'size-12 rounded-sm',
  '4xl': 'size-16 rounded-md',
} as const;

// The mark is drawn once on a 24 by 24 grid (the md size) and scales with the tile.
export function Logo({ size = 'md', label }: LogoProps) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx('inline-flex shrink-0 bg-neutral-strong icon-neutral-inverse', sizes[size])}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-full">
        {MARK.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  );
}
