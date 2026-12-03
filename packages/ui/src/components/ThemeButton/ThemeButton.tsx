import { Moon, Sun } from 'lucide-react';
import { IconButton } from '../IconButton';
import { useTheme, type Theme } from './useTheme';

export interface ThemeButtonProps {
  /** The `aria-label` while the theme is Light (the action is to go dark). Set it to translate it. */
  switchToDarkLabel?: string;
  /** The `aria-label` while the theme is Dark (the action is to go light). Set it to translate it. */
  switchToLightLabel?: string;
  /**
   * Controls the theme yourself instead of letting the button set `data-theme` on `<html>`, follow
   * the system and store the choice. Storybook does this to keep its toolbar in step.
   */
  theme?: Theme;
  /** Called with the theme the press asks for. Use it with `theme`. */
  onThemeChange?: (theme: Theme) => void;
}

interface ViewProps extends Required<
  Pick<ThemeButtonProps, 'switchToDarkLabel' | 'switchToLightLabel'>
> {
  theme: Theme;
  onToggle: () => void;
}

// The icon shows the theme you are in (moon in Light, sun in Dark); the label names the action.
function View({ theme, onToggle, switchToDarkLabel, switchToLightLabel }: ViewProps) {
  const isDark = theme === 'dark';
  return (
    <IconButton
      icon={isDark ? Sun : Moon}
      label={isDark ? switchToLightLabel : switchToDarkLabel}
      variant="tertiary"
      shape="circle"
      onPress={onToggle}
    />
  );
}

function Automatic(
  props: Required<Pick<ThemeButtonProps, 'switchToDarkLabel' | 'switchToLightLabel'>>,
) {
  const { theme, toggle } = useTheme();
  return <View {...props} theme={theme} onToggle={toggle} />;
}

/**
 * A tertiary circle IconButton that switches the page between Light and Dark. It shows `moon` in
 * Light and `sun` in Dark.
 */
export function ThemeButton({
  switchToDarkLabel = 'Switch to dark theme',
  switchToLightLabel = 'Switch to light theme',
  theme,
  onThemeChange,
}: ThemeButtonProps) {
  const labels = { switchToDarkLabel, switchToLightLabel };
  if (theme === undefined) return <Automatic {...labels} />;
  return (
    <View
      {...labels}
      theme={theme}
      onToggle={() => onThemeChange?.(theme === 'dark' ? 'light' : 'dark')}
    />
  );
}
