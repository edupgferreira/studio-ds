// For the stories: leaves props out of the docs props table and the Controls panel. They still work.
// Used for the props a component inherits from React Aria that nobody needs to look up (press,
// hover and key events, form attributes, aria-* attributes), so each table lists what matters.
export const hideProps = (...names: string[]) =>
  Object.fromEntries(names.map((name) => [name, { table: { disable: true } }]));

// What every React Aria button inherits.
export const buttonNoise = [
  'onPressStart',
  'onPressEnd',
  'onPressChange',
  'onPressUp',
  'onClick',
  'autoFocus',
  'onFocus',
  'onBlur',
  'onFocusChange',
  'onKeyDown',
  'onKeyUp',
  'onHoverStart',
  'onHoverEnd',
  'onHoverChange',
  'aria-disabled',
  'aria-expanded',
  'aria-haspopup',
  'aria-controls',
  'aria-pressed',
  'aria-current',
  'aria-describedby',
  'excludeFromTabOrder',
  'preventFocusOnPress',
  'form',
  'formAction',
  'formEncType',
  'formMethod',
  'formNoValidate',
  'formTarget',
  'name',
  'value',
  'id',
  'slot',
  'render',
  'isPending',
] as const;
