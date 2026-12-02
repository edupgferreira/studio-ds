import { cx } from '../../utils/cx';
import { useMenuSize, type MenuSize } from '../Menu/context';
import { Spinner } from '../Spinner/Spinner';

export interface MenuMessageProps {
  /** Takes the Menu's size when left out. */
  size?: MenuSize;
  /** `empty` shows `label`; `loading` shows a Spinner and “Loading…”. */
  variant?: 'empty' | 'loading';
  /** The message, for `empty`. */
  label?: string;
}

// As tall as a MenuItem of the same size, centred, in the MenuItem text style.
const sizes = {
  sm: 'min-h-8 py-1 field-md-regular',
  md: 'min-h-10 py-2 field-md-regular',
  lg: 'min-h-12 py-3 body-md-regular',
} as const;

const spinners = { sm: 'sm', md: 'md', lg: 'md' } as const;

/**
 * A row for a Menu with nothing to choose yet. Give it to the Menu's `renderEmptyState`. It is not
 * an option, so it can't be focused or selected.
 */
export function MenuMessage({ size, variant = 'empty', label = 'No results' }: MenuMessageProps) {
  const menuSize = useMenuSize();
  const s = size ?? menuSize;
  return (
    <div
      className={cx(
        'flex items-center justify-center gap-2 px-3 text-center text-neutral-subtle',
        sizes[s],
      )}
    >
      {variant === 'loading' ? (
        <>
          <Spinner size={spinners[s]} />
          <span>Loading…</span>
        </>
      ) : (
        <span>{label}</span>
      )}
    </div>
  );
}
