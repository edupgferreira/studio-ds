// Look shared by Checkbox, Radio and Switch (and their groups), from the Figma Checkbox, Radio,
// Switch, CheckboxGroup and RadioGroup sets. Hover, focus and pressed come from React Aria's data
// attributes, on the box, circle or track (the `data-*` attributes set on it from the render props).

import { createContext, useContext } from 'react';

export type ChoiceSize = 'sm' | 'md';
export type ChoiceVariant = 'default' | 'highlight';

export interface ChoiceGroupContextValue {
  size: ChoiceSize;
  variant: ChoiceVariant;
}

// Set by CheckboxGroup and RadioGroup, so size and variant pass down to their items.
export const ChoiceGroupContext = createContext<ChoiceGroupContextValue>({
  size: 'md',
  variant: 'default',
});

export const useChoiceGroup = () => useContext(ChoiceGroupContext);

// The row: control and content side by side, 8px apart. The row is the hit area.
export const choiceRow = 'group relative flex items-start gap-2 outline-none';

// The control cell is as tall as the label's first line (24px md, 20px sm), and centres the box.
export const choiceControlCell = {
  sm: 'flex h-5 shrink-0 items-center justify-center',
  md: 'flex h-6 shrink-0 items-center justify-center',
} as const;

export const choiceLabel = {
  sm: 'body-sm-regular',
  md: 'body-md-regular',
} as const;

export const choiceDescription = {
  sm: 'body-xs-regular',
  md: 'body-sm-regular',
} as const;

// Label and description colours: default, and Disabled when the row is.
export const choiceLabelColour = 'text-neutral-default group-data-disabled:text-neutral-disabled';
export const choiceDescriptionColour =
  'text-neutral-subtle group-data-disabled:text-neutral-disabled';

// The box (Checkbox, Radio): the 1px border is drawn inside by ::before. Unfilled it is
// Border/Neutral/Strong on Background/Neutral/Base; filled it has no border and a strong fill.
// `data-filled` is set by the component (selected or indeterminate), `data-invalid` by validation.
export const choiceBoxBase =
  'relative flex shrink-0 items-center justify-center bg-neutral-base outline-none ' +
  'hover-fade before:hover-fade data-invalid:transition-none data-invalid:before:transition-none ' +
  'before:pointer-events-none before:absolute before:inset-0 before:border before:border-neutral-strong ' +
  'data-hovered:bg-neutral-base-hover data-hovered:before:border-neutral-strong-hover ' +
  'data-invalid:before:border-danger-default data-invalid:data-hovered:before:border-danger-hover ' +
  'data-focus-visible:focus-ring-edge data-invalid:data-focus-visible:focus-ring-outside ' +
  'data-disabled:bg-neutral-disabled data-disabled:before:border-neutral-disabled ' +
  'data-disabled:data-hovered:bg-neutral-disabled data-disabled:data-hovered:before:border-neutral-disabled ' +
  'data-disabled:data-invalid:before:border-neutral-disabled';

// Filled: strong neutral (or highlight), danger when invalid, disabled tokens when disabled.
export const choiceFilled = {
  default:
    'data-filled:bg-neutral-strong data-filled:before:border-transparent ' +
    'data-filled:data-hovered:bg-neutral-strong-hover data-filled:data-hovered:before:border-transparent ' +
    'data-filled:data-focus-visible:focus-ring-outside',
  highlight:
    'data-filled:bg-highlight-default data-filled:before:border-transparent ' +
    'data-filled:data-hovered:bg-highlight-hover data-filled:data-hovered:before:border-transparent ' +
    'data-filled:data-focus-visible:focus-ring-outside',
} as const;

export const choiceFilledInvalid =
  'data-filled:data-invalid:bg-danger-default data-filled:data-invalid:before:border-transparent ' +
  'data-filled:data-invalid:data-hovered:bg-danger-hover data-filled:data-invalid:data-hovered:before:border-transparent';

export const choiceFilledDisabled =
  'data-filled:data-disabled:bg-neutral-disabled data-filled:data-disabled:before:border-transparent ' +
  'data-filled:data-disabled:data-hovered:bg-neutral-disabled';

// The mark inside a filled box (check, minus, dot): Icon/Neutral/Inverse on neutral fills,
// On Solid on highlight and danger fills, Disabled when disabled.
export const choiceMark = {
  default:
    'icon-neutral-inverse group-data-invalid:icon-neutral-on-solid group-data-disabled:icon-neutral-disabled',
  highlight: 'icon-neutral-on-solid group-data-disabled:icon-neutral-disabled',
} as const;

// Groups: label (with “(optional)”), items, description, 8px apart.
export const choiceGroup = 'flex flex-col gap-2';
export const choiceGroupLabel = 'flex items-baseline gap-1';
export const choiceGroupDescription =
  'body-xs-regular text-neutral-subtle data-invalid:text-danger-default';

// Items: vertical 12px (md) or 8px (sm); horizontal 24px (md) or 16px (sm).
export const choiceItems = {
  vertical: { sm: 'flex flex-col gap-2', md: 'flex flex-col gap-3' },
  horizontal: { sm: 'flex flex-wrap gap-x-4 gap-y-2', md: 'flex flex-wrap gap-x-6 gap-y-3' },
} as const;
