import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  Ellipsis,
  ExternalLink,
  FileText,
  ArrowLeftRight,
  Globe,
  Link,
  Lock,
  MapPin,
  Mail,
  Menu,
  Moon,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  Star,
  Sun,
  Tag,
  User,
  X,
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

// For the stories: an icon property as a select. Each component gets a short list of icons that
// suit what it is used for, all from lucide-react and (by the same name) in the Figma Icons & Media
// library. Icons are decorative, so the control swaps one in or out: `none` is first where the icon
// is optional. The mapping turns the option's name into the icon component. `iconAfter` on a
// NavBarItem stays a boolean (it is always the chevron-down).
const iconControl = (icons: Record<string, unknown>, optional = true) => ({
  control: 'select' as const,
  options: optional ? ['none', ...Object.keys(icons)] : Object.keys(icons),
  mapping: { ...(optional ? { none: undefined } : {}), ...icons },
});

export const fieldIconControl = iconControl({
  search: Search,
  mail: Mail,
  phone: Phone,
  link: Link,
  lock: Lock,
  user: User,
  calendar: Calendar,
});

export const selectIconControl = iconControl({
  search: Search,
  globe: Globe,
  'map-pin': MapPin,
  user: User,
  calendar: Calendar,
  tag: Tag,
});

// Autocomplete's icon is the search icon by default; `none` removes it (null, not undefined).
const autocompleteIcons = iconControl({
  search: Search,
  'map-pin': MapPin,
  user: User,
  'file-text': FileText,
});
export const autocompleteIconControl = {
  ...autocompleteIcons,
  mapping: { ...autocompleteIcons.mapping, none: null },
};

export const buttonIconControl = iconControl({
  plus: Plus,
  download: Download,
  send: Send,
  'arrow-right': ArrowRight,
  'external-link': ExternalLink,
  pencil: Pencil,
});

export const iconButtonIconControl = iconControl(
  {
    moon: Moon,
    sun: Sun,
    menu: Menu,
    x: X,
    search: Search,
    'share-2': Share2,
    ellipsis: Ellipsis,
    settings: Settings,
  },
  false,
);

export const menuItemIconControl = iconControl({
  pencil: Pencil,
  copy: Copy,
  'share-2': Share2,
  download: Download,
  globe: Globe,
  settings: Settings,
  'arrow-left-right': ArrowLeftRight,
});

export const tagIconControl = iconControl({ check: Check, star: Star, clock: Clock });

// The arg that goes with an icon select: the option's name (`'none'`, `'search'`, …). Args are typed
// as the component's props, so the name needs this cast; the control's mapping turns it into the icon.
export const iconArg = (name: string): never => name as never;

// Groups the strings that become accessible names (labels for screen readers) in one place in the
// Controls panel, so they are easy to find and are not mistaken for visible copy.
export const accessibilityLabel = (extra: Record<string, unknown> = {}) => ({
  control: 'text' as const,
  table: { category: 'Accessibility labels' },
  ...extra,
});

// `autoComplete` as a select of the standard tokens, so nobody has to remember the spelling.
export const autoCompleteControl = {
  control: 'select' as const,
  options: [
    'off',
    'name',
    'given-name',
    'family-name',
    'email',
    'username',
    'current-password',
    'new-password',
    'one-time-code',
    'tel',
    'url',
    'street-address',
    'postal-code',
    'country-name',
  ],
  description:
    'The browser’s autofill hint. Pair it with `type`: `email` with `email`, `password` with `current-password` or `new-password`, `tel` with `tel`.',
};

// Link targets as a select. Free text would let a typo navigate the Storybook iframe away. The
// options are names (the characters of a real address do not survive in a story URL); the mapping
// turns the name into the address. Use `hrefArg` for the arg that goes with it.
const hrefTargets = {
  top: '#',
  projects: '#projects',
  main: '#main',
  home: '/',
  external: 'https://example.com',
};
export const hrefControl = (optional = false, names = ['top', 'projects', 'home', 'external']) => ({
  control: 'select' as const,
  options: [...(optional ? ['none'] : []), ...names],
  mapping: {
    ...(optional ? { none: undefined } : {}),
    ...Object.fromEntries(names.map((n) => [n, hrefTargets[n as keyof typeof hrefTargets]])),
  },
});
export const hrefArg = (name: string): never => name as never;

// Slot presets for Dialog and BottomSheet: a select of ready-made body and action sets. The story
// turns the chosen name into content (see `bodyFor` and `actionsFor` in the stories).
export const bodyPresetControl = {
  name: 'body',
  control: 'select' as const,
  options: ['short text', 'long text (scrolls)', 'form'],
  description: 'Ready-made body content for the `children` slot.',
};

export const actionsPresetControl = (
  options = ['two buttons', 'one button', 'destructive', 'none'],
) => ({
  name: 'actions',
  control: 'select' as const,
  options,
  description: 'Ready-made Buttons for the `actions` slot.',
});
