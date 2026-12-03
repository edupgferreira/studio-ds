import {
  Download,
  Link,
  Lock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Star,
  User,
} from 'lucide-react';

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

// For the stories: an icon property (`iconBefore`) as a select. Icons are decorative, so the
// control swaps one in or out: `none` is the default. The mapping turns the option into the icon
// component. `iconAfter`, which tends to be set on purpose, stays a boolean.
const iconControl = (icons: Record<string, unknown>) => ({
  control: 'select' as const,
  options: ['none', ...Object.keys(icons)],
  mapping: { none: undefined, ...icons },
});

// The icons that suit a text field, by input type: search, email, tel, url, password and a name.
export const fieldIconControl = iconControl({
  search: Search,
  mail: Mail,
  phone: Phone,
  link: Link,
  lock: Lock,
  user: User,
});

// A few general icons for buttons, menu items, tags and selects.
export const iconBeforeControl = iconControl({
  plus: Plus,
  pencil: Pencil,
  star: Star,
  download: Download,
  send: Send,
  'map-pin': MapPin,
});

// The arg that goes with an icon select: the option's name (`'none'`, `'plus'`, …). Args are typed
// as the component's props, so the name needs this cast; the control's mapping turns it into the icon.
export const iconArg = (name: string): never => name as never;
