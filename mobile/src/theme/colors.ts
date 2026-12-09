/**
 * LEGACY colour keys, kept so screens that still call `useTheme().colors.card` etc. keep working
 * while they are moved onto the design system. They now point at the Version 2 palette.
 *
 * Do not use this in new code: import `color` / `palette` from './tokens', or use the components in `src/ui`.
 * Remove this file once no screen reads `useTheme().colors`.
 */
import { color, palette } from './tokens';

export const brand = {
  orange: palette.orange,
  orangeLight: palette.orangeText,
  // The redesign has no blue accent: orange is the only accent colour.
  blue: palette.orangeText,
  blueLight: palette.orangeText,
  green: palette.success,
  red: palette.danger,
};

export const dark = {
  background: color.background,
  backgroundSecondary: color.surface,
  card: color.surface,
  text: color.text,
  textSecondary: color.textMuted,
  border: color.border,
  inputBackground: color.surface,
  placeholder: color.placeholder,
};

export const colors = { brand, dark };

/** The app is dark only. */
export type ThemeMode = 'dark';
export type ThemeColors = typeof dark;

export default colors;
