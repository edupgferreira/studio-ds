// Look shared by the text fields (Input, Select, Autocomplete), from the Figma Input set. The box
// is a RAC Group, so hover, focus and the error and disabled states come from its data attributes.

export type FieldSize = 'sm' | 'md' | 'lg';

// Height, radius and horizontal padding. The 1px border is drawn inside by ::before, so the
// padding is measured from the outer edge, as in Figma. Text: field/md-regular (16px on phones,
// 14px from md) for sm and md, body/md-regular (16px always) for lg.
export const fieldBoxSizes = {
  sm: 'h-8 rounded-sm px-3 before:rounded-sm',
  md: 'h-10 rounded-md px-3 before:rounded-md',
  lg: 'h-12 rounded-lg px-3 before:rounded-lg',
} as const;

export const fieldTextSizes = {
  sm: 'field-md-regular',
  md: 'field-md-regular',
  lg: 'body-md-regular',
} as const;

// Base, hover, focus, error, disabled and read-only. A Strong Hover border while focused. The
// ring sits on the edge, and 2px outside in error so the red border stays visible.
export const fieldBox =
  'relative flex w-full items-center gap-2 bg-neutral-base outline-none ' +
  'hover-fade before:hover-fade data-focus-within:before:transition-none data-invalid:before:transition-none ' +
  'before:pointer-events-none before:absolute before:inset-0 before:border before:border-neutral-strong ' +
  'data-hovered:bg-neutral-base-hover data-hovered:before:border-neutral-strong-hover ' +
  'data-focus-within:before:border-neutral-strong-hover ' +
  'data-focus-visible:focus-ring-edge ' +
  'data-invalid:before:border-danger-default data-invalid:data-hovered:before:border-danger-hover ' +
  'data-invalid:data-focus-within:before:border-danger-default data-invalid:data-focus-visible:focus-ring-outside ' +
  'group-data-readonly:bg-neutral-subtle group-data-readonly:before:border-neutral-subtle ' +
  'group-data-readonly:data-hovered:bg-neutral-subtle group-data-readonly:data-hovered:before:border-neutral-subtle ' +
  'data-disabled:cursor-not-allowed data-disabled:bg-neutral-disabled data-disabled:before:border-neutral-disabled';

// The text itself: Text/Neutral/Default, placeholder Subtlest, Disabled, and Subtle when read-only.
export const fieldInput =
  'min-w-0 grow bg-transparent text-neutral-default outline-none placeholder:text-neutral-subtlest ' +
  'disabled:cursor-not-allowed disabled:text-neutral-disabled disabled:placeholder:text-neutral-disabled ' +
  'read-only:text-neutral-subtle';

export const fieldLabel = {
  sm: 'body-sm-semibold',
  md: 'body-sm-semibold',
  lg: 'body-md-semibold',
} as const;

export const fieldNecessity = {
  sm: 'body-sm-regular',
  md: 'body-sm-regular',
  lg: 'body-md-regular',
} as const;

export const fieldDescription =
  'body-xs-regular text-neutral-subtlest data-invalid:text-danger-default';
