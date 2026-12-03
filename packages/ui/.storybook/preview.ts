import type { Preview } from '@storybook/react-vite';
import { withThemeByDataAttribute } from '@storybook/addon-themes';
import './storybook.generated.css';
import { viewports } from './viewports.generated';
import { DocsTemplate } from '../src/foundations/DocsTemplate';
import { ThemedDocsContainer } from '../src/foundations/ThemedDocsContainer';

const preview: Preview = {
  decorators: [
    // Light and Dark come from the semantic variable modes, switched with [data-theme].
    withThemeByDataAttribute({
      themes: { light: 'light', dark: 'dark' },
      defaultTheme: 'light',
      attributeName: 'data-theme',
    }),
  ],
  parameters: {
    layout: 'fullscreen',
    viewport: { options: viewports },
    a11y: { test: 'error' },
    docs: { page: DocsTemplate, container: ThemedDocsContainer },
  },
};

export default preview;
