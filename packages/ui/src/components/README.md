# Components

One folder per component, named as in Figma:

```
Button/
  Button.tsx
  Button.stories.tsx
  index.ts
```

Build order (decision 031): Divider, Spinner, Button → IconButton, CloseButton → Logo, NavBarItem → Tag → MenuItem, MenuSectionHeader, MenuMessage, Menu → BottomSheet, Dialog, Tooltip, NavBarMenu, NavBar → Input, Checkbox, CheckboxGroup, Radio, RadioGroup, Switch, SegmentedControlItem, SegmentedControl, Select, Autocomplete.
