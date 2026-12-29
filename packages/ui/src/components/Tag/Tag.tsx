import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import {
  Button as AriaButton,
  Tag as AriaTag,
  TagGroup as AriaTagGroup,
  TagList as AriaTagList,
  type Key,
  type TagGroupProps as AriaTagGroupProps,
  type TagProps as AriaTagProps,
} from 'react-aria-components';
import { cx } from '../../utils/cx';
import type { IconComponent } from '../../utils/icon';

export interface TagProps extends Pick<AriaTagProps, 'href' | 'target' | 'rel'> {
  /** Identifies the tag. It is what `onRemove` on the TagGroup receives. */
  id: Key;
  /** The tag's text. Figma's `✏️ label`. */
  label: string;
  /** default is outlined; the others are filled. */
  variant?:
    | 'default'
    | 'neutral'
    | 'new'
    | 'highlight'
    | 'highlight-subtle'
    | 'warning'
    | 'danger'
    | 'success'
    | 'beta';
  /** An icon component, for example a lucide-react icon. It is decorative (aria-hidden). */
  iconBefore?: IconComponent;
}

export interface TagGroupProps extends Pick<
  AriaTagGroupProps,
  'aria-label' | 'aria-labelledby' | 'aria-describedby' | 'onRemove'
> {
  /** The Tags. With `onRemove` set, every Tag shows the ✕ and can be removed with Backspace or Delete. */
  children: ReactNode;
}

// Fill, text colour, icon colour and focus ring per variant. Hover and keyboard focus share one
// look (the Hover fill). React Aria's Tag doesn't report hover, so hover is the CSS :hover state.
// The text and ✕ of new, highlight, danger and success use the On Solid tokens: Figma binds them
// to Inverse, which turns near-black in Dark on these fills (contrast 2.7 to 3.4, under 4.5). Only the outlined default keeps its ring on the edge; filled
// tags show it 2px outside.
const looks = {
  default: {
    rest:
      'relative bg-neutral-base text-neutral-default before:pointer-events-none before:absolute before:inset-0 ' +
      'before:rounded-xs before:border before:border-neutral-default',
    active: 'hover:bg-neutral-base-hover data-focus-visible:bg-neutral-base-hover',
    ring: 'data-focus-visible:focus-ring-edge',
    icon: 'icon-neutral-default',
    remove: 'icon-neutral-subtle',
  },
  neutral: {
    rest: 'bg-neutral-subtle text-neutral-default',
    active: 'hover:bg-neutral-subtle-hover data-focus-visible:bg-neutral-subtle-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-neutral-default',
    remove: 'icon-neutral-subtle',
  },
  new: {
    rest: 'bg-accent-default text-neutral-on-solid',
    active: 'hover:bg-accent-hover  data-focus-visible:bg-accent-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-neutral-on-solid',
    remove: 'icon-neutral-on-solid',
  },
  highlight: {
    rest: 'bg-highlight-default text-neutral-on-solid',
    active: 'hover:bg-highlight-hover data-focus-visible:bg-highlight-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-neutral-on-solid',
    remove: 'icon-neutral-on-solid',
  },
  'highlight-subtle': {
    rest: 'bg-highlight-subtle text-neutral-default',
    active: 'hover:bg-highlight-subtle-hover data-focus-visible:bg-highlight-subtle-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-neutral-default',
    remove: 'icon-neutral-default',
  },
  warning: {
    rest: 'bg-warning-default text-warning-on-solid',
    active: 'hover:bg-warning-hover data-focus-visible:bg-warning-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-warning-on-solid',
    remove: 'icon-warning-on-solid',
  },
  danger: {
    rest: 'bg-danger-default text-neutral-on-solid',
    active: 'hover:bg-danger-hover data-focus-visible:bg-danger-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-neutral-on-solid',
    remove: 'icon-neutral-on-solid',
  },
  success: {
    rest: 'bg-success-default text-neutral-on-solid',
    active: 'hover:bg-success-hover data-focus-visible:bg-success-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-neutral-on-solid',
    remove: 'icon-neutral-on-solid',
  },
  beta: {
    rest: 'bg-highlight-strong text-neutral-on-solid',
    active: 'hover:bg-highlight-strong-hover data-focus-visible:bg-highlight-strong-hover',
    ring: 'data-focus-visible:focus-ring-outside',
    icon: 'icon-neutral-on-solid',
    remove: 'icon-neutral-on-solid',
  },
} as const;

// 24px tall (size-md), radius-xs, 12px semibold label, 8px side padding, 4px gap.
const base =
  'inline-flex h-6 shrink-0 items-center gap-1 rounded-xs px-2 outline-none body-xs-semibold';

/** A tag that only looks like one, for other components (the Tag in a MenuItem). Not interactive. */
export function TagBadge({ label, variant = 'new' }: Pick<TagProps, 'label' | 'variant'>) {
  return <span className={cx(base, looks[variant].rest)}>{label}</span>;
}

export function Tag({ id, label, variant = 'default', iconBefore: IconBefore, ...link }: TagProps) {
  const look = looks[variant];
  return (
    <AriaTag
      {...link}
      id={id}
      textValue={label}
      className={({ allowsRemoving }) =>
        // The fill only reacts when the tag does something: it can be removed, or it is a link.
        cx(
          base,
          look.rest,
          look.ring,
          (allowsRemoving || link.href !== undefined) &&
            cx(look.active, 'cursor-pointer hover-fade'),
        )
      }
    >
      {({ allowsRemoving }) => (
        <>
          {IconBefore && <IconBefore aria-hidden className={cx('size-4', look.icon)} />}
          <span>{label}</span>
          {allowsRemoving && (
            <AriaButton
              slot="remove"
              className="inline-flex h-4 cursor-pointer items-center pl-1 outline-none"
            >
              <X aria-hidden="true" strokeWidth={2} className={cx('size-4', look.remove)} />
            </AriaButton>
          )}
        </>
      )}
    </AriaTag>
  );
}

/** A group of Tags: React Aria's TagGroup (`role="grid"`). Arrow keys move between the Tags. */
export function TagGroup({ children, ...props }: TagGroupProps) {
  return (
    <AriaTagGroup {...props}>
      <AriaTagList className="flex flex-wrap gap-2">{children}</AriaTagList>
    </AriaTagGroup>
  );
}
