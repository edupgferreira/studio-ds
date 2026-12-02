import { Separator } from 'react-aria-components';
import { cx } from '../../utils/cx';

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  /** Line thickness: sm 1px, md 2px, lg 4px. */
  size?: 'sm' | 'md' | 'lg';
  /** A purely decorative divider is hidden from screen readers instead of announced as a separator. */
  decorative?: boolean;
}

// The box is always 4px across its axis (space-1), so a thicker line never shifts the layout.
// The line is a centred, rounded border drawn by ::before.
const box = {
  horizontal: 'flex h-1 w-full items-center',
  vertical: 'flex h-full w-1 justify-center',
} as const;

const line = {
  horizontal: {
    sm: 'before:w-full before:border-t',
    md: 'before:w-full before:border-t-2',
    lg: 'before:w-full before:border-t-4',
  },
  vertical: {
    sm: 'before:h-full before:border-l',
    md: 'before:h-full before:border-l-2',
    lg: 'before:h-full before:border-l-4',
  },
} as const;

export function Divider({ orientation = 'horizontal', size = 'sm', decorative }: DividerProps) {
  const className = cx(
    box[orientation],
    line[orientation][size],
    'shrink-0 before:rounded-full before:border-neutral-subtle',
  );
  if (decorative) return <div aria-hidden="true" className={className} />;
  return <Separator orientation={orientation} className={className} />;
}
