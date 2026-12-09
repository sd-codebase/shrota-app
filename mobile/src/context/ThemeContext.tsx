import React, { createContext, useContext, ReactNode } from 'react';
import { brand, dark, ThemeMode, ThemeColors } from '../theme';

/**
 * The app is dark only (Version 2 redesign), so there is nothing to load or toggle.
 * This context remains only so screens that still read `useTheme().colors` keep working
 * until they are moved to the design system (`src/ui`, `src/theme/tokens`).
 */
interface ThemeContextType {
  theme: ThemeMode;
  colors: ThemeColors & { brand: typeof brand };
  isDark: true;
}

const value: ThemeContextType = {
  theme: 'dark',
  colors: { ...dark, brand },
  isDark: true,
};

const ThemeContext = createContext<ThemeContextType>(value);

export function ThemeProvider({ children }: { children: ReactNode }) {
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
  return useContext(ThemeContext);
}

export default ThemeContext;
