import { cx } from '../../utils/cx';

/**
 * The menu button's icon: Lucide's `menu`, which turns into Lucide's `x` while the menu is open
 * (decision 075). Internal to the NavBar. One SVG for both states, so the lines can move: the
 * button's `aria-expanded` drives them, in `styles/menu-icon.css`. Always decorative, because the
 * button's label says “Open menu” or “Close menu”.
 */
export function MenuIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
      className={cx('menu-icon', className)}
    >
      <g className="menu-icon-top">
        <line x1="4" y1="5" x2="20" y2="5" />
      </g>
      <g className="menu-icon-middle">
        <line x1="4" y1="12" x2="20" y2="12" />
      </g>
      <g className="menu-icon-bottom">
        <line x1="4" y1="19" x2="20" y2="19" />
      </g>
    </svg>
  );
}
