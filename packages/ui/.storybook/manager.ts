import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// Storybook's own interface (sidebar, toolbar, panels) uses the Studio DS fonts. The font files
// are loaded in manager-head.html. The interface itself stays Storybook's light theme.
// The name on two lines beside the Logo (lg). Storybook's interface doesn't load the tokens, so the
// muted colour is written out: Text/Neutral/Subtle in Light.
const brand = `
  <span style="display: flex; align-items: center; gap: 8px; white-space: nowrap; line-height: 16px">
    <img src="./logo.svg" alt="" width="32" height="32" />
    <span style="font-weight: 600">
      Edu Ferreira Studio
      <span style="display: block; font-size: 12px; font-weight: 400; color: #56546a">Design system</span>
    </span>
  </span>`;

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: brand,
    fontBase: '"Aileron", sans-serif',
    fontCode: '"Source Code Pro", monospace',
  }),
});
