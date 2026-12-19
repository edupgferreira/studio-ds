import type { Meta, StoryObj } from '@storybook/react-vite';
import { ToolbarThemeButton, ToolbarThemeProvider } from '../../utils/ToolbarThemeButton';
import { accessibilityLabel, hideProps } from '../../utils/docsProps';
import { ThemeButton, type ThemeButtonProps } from './ThemeButton';

const meta = {
  title: 'Components/ThemeButton',
  component: ThemeButton,
  tags: ['autodocs'],
  decorators: [ToolbarThemeProvider],
  args: {
    switchToDarkLabel: 'Switch to dark theme',
    switchToLightLabel: 'Switch to light theme',
  },
  argTypes: {
    ...hideProps('theme', 'onThemeChange'),
    switchToDarkLabel: accessibilityLabel(),
    switchToLightLabel: accessibilityLabel(),
  },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: [
          'A tertiary IconButton (square corners, md 40px by default; in a NavBar it takes the bar’s size from lg) that switches the page between Light and Dark. It lives in the NavBar’s utilities and compact actions, but works anywhere.',
          '',
          '**Look.** It shows the theme you are in: `moon` in Light and `sun` in Dark. The label names the action: “Switch to dark theme” in Light and “Switch to light theme” in Dark. Both are props (`switchToDarkLabel`, `switchToLightLabel`), so they can be translated.',
          '',
          '**Behaviour.** It sets `data-theme="light"` or `"dark"` on `<html>`. On a first visit the theme follows `prefers-color-scheme` (and keeps following it while the system changes). After a press the choice is stored in `localStorage` (key `theme`) and wins over the system. The button reads `<html data-theme>`, so every ThemeButton on the page stays in step.',
          '',
          '**Code.** `ThemeButton` is built on `IconButton`; `useTheme()` returns `{ theme, setTheme, toggle }` for a custom control. To avoid a flash of the wrong theme, set `data-theme` from the stored choice (or the system) in a small inline script in `<head>`. In Storybook the stories pass `theme` and `onThemeChange` (the controlled mode) to wire the button to the toolbar theme, so pressing it switches Light and Dark and the toolbar stays in step.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof ThemeButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// Wired to the toolbar theme: pressing it switches Light and Dark and the toolbar follows.
export const Playground: Story = {
  render: (args: ThemeButtonProps) => <ToolbarThemeButton {...args} />,
};

// The button on its own: it sets data-theme itself, follows the system until pressed and stores
// the choice. Use the toolbar and this one at the same time and the page theme wins.
export const Automatic: Story = {
  tags: ['!autodocs'],
  render: (args: ThemeButtonProps) => <ThemeButton {...args} />,
};
