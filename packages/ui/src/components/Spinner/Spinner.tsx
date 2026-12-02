import { LoaderCircle } from 'lucide-react';
import { cx } from '../../utils/cx';

export interface SpinnerProps {
  /** Sizing token: 16px (sm), 20px (md, the default) or 24px (lg). */
  size?: 'sm' | 'md' | 'lg';
  /** Neutral surfaces use the highlight icon colour; strong fills follow the label (`current`). */
  tone?: 'highlight' | 'current';
}

const sizes = { sm: 'size-4', md: 'size-5', lg: 'size-6' } as const;
const tones = { highlight: 'icon-highlight-default', current: '' } as const;

// Figma's loader-circle icon, turning. Always decorative: the parent carries aria-busy and
// says what is loading. It keeps turning under prefers-reduced-motion (motion.css).
export function Spinner({ size = 'md', tone = 'highlight' }: SpinnerProps) {
  return (
    <LoaderCircle
      aria-hidden="true"
      strokeWidth={2}
      className={cx('animate-spin', sizes[size], tones[tone])}
    />
  );
}
