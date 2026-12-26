import { useState } from 'react';
import { User } from 'lucide-react';
import { cx } from '../../utils/cx';

export interface AvatarProps {
  /** sm 32px, md 40px (default), lg 48px, xl 64px. */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** The person's full name: the photo's alt text, and where the initials come from. */
  name?: string;
  /** The photo: square, at least 192px, cropped close to the face. */
  src?: string;
  /** Hides the avatar from screen readers, for when the name is written next to it. */
  decorative?: boolean;
}

// Always a circle, because it always shows a person: brands keep the Logo's rounded square. The
// fill is the ground for the initials and the icon, and shows while the photo loads.
const base =
  'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-default';

const sizes = {
  sm: { box: 'size-8', text: 'body-xs-semibold', icon: 'size-4' },
  md: { box: 'size-10', text: 'body-sm-semibold', icon: 'size-5' },
  lg: { box: 'size-12', text: 'body-md-semibold', icon: 'size-6' },
  xl: { box: 'size-16', text: 'heading-lg-semibold', icon: 'size-8' },
} as const;

/** The first letters of the first and last names: “Eduardo Ferreira” gives “EF”. */
function initialsOf(name: string) {
  const words = name.split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  // Spread by character, not by code unit, so an accented or non-Latin letter stays whole.
  return letters.map((word) => [...(word ?? '')][0]?.toLocaleUpperCase() ?? '').join('');
}

/**
 * Shows who a person is: the photo if it loads, their initials if it doesn't, or the user icon if
 * there is no name. It isn't interactive: put it inside a link or a button to make it one.
 */
export function Avatar({ size = 'md', name, src, decorative = false }: AvatarProps) {
  // The src that failed, not a yes or no, so a new src gets its own try.
  const [failed, setFailed] = useState<string>();
  const s = sizes[size];
  const label = name?.trim();
  const className = cx(base, s.box);

  if (src && src !== failed) {
    return (
      <span className={className}>
        <img
          src={src}
          alt={decorative ? '' : (label ?? '')}
          onError={() => setFailed(src)}
          className="size-full object-cover"
        />
      </span>
    );
  }
  // The initials aren't read out as letters: the whole avatar is an image with the person's name.
  const access =
    decorative || !label
      ? ({ 'aria-hidden': true } as const)
      : ({ role: 'img', 'aria-label': label } as const);
  return (
    <span {...access} className={className}>
      {label ? (
        <span className={cx(s.text, 'text-neutral-default')}>{initialsOf(label)}</span>
      ) : (
        <User aria-hidden className={cx(s.icon, 'icon-neutral-subtle')} />
      )}
    </span>
  );
}
