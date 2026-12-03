import type { ReactNode } from 'react';
import { ToggleButtonGroup, type Key } from 'react-aria-components';
import { cx } from '../../utils/cx';
import { SegmentedControlSizeContext } from './context';

export interface SegmentedControlProps {
  /** sm is 32px (desktop only), md is 40px, the same heights as Button. */
  size?: 'sm' | 'md';
  /** The `id` of the active item, for a controlled control. */
  value?: Key;
  /** The `id` of the item that starts active. */
  defaultValue?: Key;
  /** Called with the `id` of the newly active item. */
  onChange?: (value: Key) => void;
  isDisabled?: boolean;
  /** Names the group. Required: the control has no visible label of its own. */
  'aria-label': string;
  'aria-describedby'?: string;
  /** The SegmentedControlItems (two to five, all the same size as the control). */
  children: ReactNode;
}

const sizes = { sm: 'h-8 rounded-sm', md: 'h-10 rounded-md' } as const;

/** A row of two to five related options where exactly one is active. */
export function SegmentedControl({
  size = 'md',
  value,
  defaultValue,
  onChange,
  isDisabled,
  children,
  ...props
}: SegmentedControlProps) {
  return (
    <SegmentedControlSizeContext.Provider value={size}>
      <ToggleButtonGroup
        {...props}
        selectionMode="single"
        disallowEmptySelection
        isDisabled={isDisabled}
        selectedKeys={value === undefined ? undefined : [value]}
        defaultSelectedKeys={defaultValue === undefined ? undefined : [defaultValue]}
        onSelectionChange={(keys) => {
          const [next] = keys;
          if (next !== undefined) onChange?.(next);
        }}
        className={cx('inline-flex items-center bg-neutral-subtlest p-1', sizes[size])}
      >
        {children}
      </ToggleButtonGroup>
    </SegmentedControlSizeContext.Provider>
  );
}
