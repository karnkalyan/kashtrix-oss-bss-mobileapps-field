import React, { createContext, useContext, useMemo, useState } from 'react';
import { ColorSchemeName, useColorScheme } from 'react-native';
import { getTheme, AppTheme } from './theme';

const ThemeContext = createContext<AppTheme>(getTheme('light'));
const ThemeControlContext = createContext<{
  mode: ColorSchemeName | 'system';
  isDark: boolean;
  setDarkMode: (enabled: boolean) => void;
}>({
  mode: 'system',
  isDark: false,
  setDarkMode: () => undefined,
});

export const useAppTheme = () => useContext(ThemeContext);
export const useThemeController = () => useContext(ThemeControlContext);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const colorScheme = useColorScheme();
  const [mode, setMode] = useState<ColorSchemeName | 'system'>('system');
  const effectiveScheme = mode === 'system' ? colorScheme : mode;
  const currentTheme = getTheme(effectiveScheme);
  const controls = useMemo(
    () => ({
      mode,
      isDark: currentTheme.isDark,
      setDarkMode: (enabled: boolean) => setMode(enabled ? 'dark' : 'light'),
    }),
    [mode, currentTheme.isDark]
  );

  return (
    <ThemeContext.Provider value={currentTheme}>
      <ThemeControlContext.Provider value={controls}>
        {children}
      </ThemeControlContext.Provider>
    </ThemeContext.Provider>
  );
};
