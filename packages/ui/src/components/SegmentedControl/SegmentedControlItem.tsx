import { ToggleButton, type ToggleButtonProps } from 'react-aria-components';
import { cx } from '../../utils/cx';
import type { IconComponent } from '../../utils/icon';
import { useSegmentedControlSize } from './context';

export interface SegmentedControlItemProps extends Pick<
  ToggleButtonProps,
  'id' | 'isDisabled' | 'aria-label' | 'aria-describedby'
> {
  /** The option's text. Required: with `hideLabel` it becomes the `aria-label`. Figma's `✏️ label`. */
  label: string;
  /** An icon component, for example a lucide-react icon. It is decorative. */
  iconBefore?: IconComponent;
  /** Shows only the icon, in a square segment. Needs `iconBefore`. Figma's design-only `iconOnly`. */
  hideLabel?: boolean;
}

// sm: 24px, radius-xs, 16px icon. md: 32px, radius-sm, 20px icon. The radius is the track's minus its
// 4px padding, so the corners nest. The 1px border of the selected segment is drawn inside by
// ::before, so the padding is measured from the outer edge. Same weight in every state.
const sizes = {
  sm: {
    box: 'h-6 gap-1 rounded-xs px-2 before:rounded-xs',
    square: 'size-6 rounded-xs before:rounded-xs',
    text: 'body-xs-semibold',
    icon: 'size-4',
  },
  md: {
    box: 'h-8 gap-2 rounded-sm px-3 before:rounded-sm',
    square: 'size-8 rounded-sm before:rounded-sm',
    text: 'body-sm-semibold',
    icon: 'size-5',
  },
} as const;

const look =
  'group relative flex shrink-0 items-center justify-center whitespace-nowrap text-neutral-subtle outline-none hover-fade ' +
  'before:pointer-events-none before:absolute before:inset-0 ' +
  'data-hovered:bg-neutral-subtle-hover data-hovered:text-neutral-default ' +
  'data-selected:bg-overlay data-selected:text-neutral-default data-selected:data-hovered:bg-overlay ' +
  'data-selected:before:border data-selected:before:border-neutral-subtle data-selected:not-data-disabled:shadow-xs ' +
  'data-focus-visible:focus-ring-edge ' +
  'data-disabled:text-neutral-disabled data-disabled:data-selected:text-neutral-disabled data-disabled:data-selected:bg-neutral-disabled data-disabled:data-selected:before:border-transparent';

/** One option of a SegmentedControl. Not used on its own. */
export function SegmentedControlItem({
  label,
  iconBefore: IconBefore,
  hideLabel = false,
  ...props
}: SegmentedControlItemProps) {
  const size = useSegmentedControlSize();
  const s = sizes[size];
  const iconOnly = hideLabel && Boolean(IconBefore);
  return (
    <ToggleButton
      {...props}
      aria-label={iconOnly ? (props['aria-label'] ?? label) : props['aria-label']}
      className={cx(look, iconOnly ? s.square : s.box, s.text)}
    >
      {IconBefore && (
        <IconBefore
          aria-hidden
          className={cx(
            s.icon,
            'shrink-0 hover-fade icon-neutral-subtle group-data-hovered:icon-neutral-default group-data-selected:icon-neutral-default group-data-disabled:icon-neutral-disabled',
          )}
        />
      )}
      {!iconOnly && <span>{label}</span>}
    </ToggleButton>
  );
}
