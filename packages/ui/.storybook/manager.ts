import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// Storybook's own interface (sidebar, toolbar, panels) uses the Studio DS fonts. The font files
// are loaded in manager-head.html. The interface itself stays Storybook's light theme.
addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Studio DS',
    fontBase: '"Aileron", sans-serif',
    fontCode: '"Source Code Pro", monospace',
  }),
});
