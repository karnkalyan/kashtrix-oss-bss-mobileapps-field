import { ColorSchemeName } from 'react-native';

const lightColors = {
  primary: '#10B981', // Emerald 500
  primaryContainer: '#D1FAE5', // Light Emerald
  secondary: '#059669', // Emerald 600
  secondaryContainer: '#A7F3D0',
  onPrimary: '#FFFFFF',
  onSecondary: '#FFFFFF',
  background: '#F8F9FA',
  surface: '#FFFFFF',
  surfaceContainer: '#ECEEF0',
  surfaceContainerLow: '#F3F4F5',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerHigh: '#E6E8EA',
  surfaceContainerHighest: '#E0E3E5',
  textPrimary: '#191C1E', // on-surface
  textSecondary: '#3C494C', // on-surface-variant
  outline: '#6C797C',
  navIcon: '#6F7779',
  outlineVariant: '#BBC9CC',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',
  onError: '#FFFFFF',
  success: '#10B981',
  successContainer: '#D1FAE5',
  white: '#FFFFFF',
  transparent: 'transparent',
  primaryShadow: 'rgba(16, 185, 129, 0.08)',
  card: '#FFFFFF',
  divider: '#ECEEF0',
};

const darkColors = {
  primary: '#34D399', // Emerald 400 – brighter in dark mode
  primaryContainer: '#064E3B',
  secondary: '#6EE7B7', // Emerald 300
  secondaryContainer: '#065F46',
  onPrimary: '#003822',
  onSecondary: '#003822',
  background: '#0F1214',
  surface: '#1A1E22',
  surfaceContainer: '#242A2E',
  surfaceContainerLow: '#1E2226',
  surfaceContainerLowest: '#141819',
  surfaceContainerHigh: '#2C3236',
  surfaceContainerHighest: '#363C40',
  textPrimary: '#E2E6E9',
  textSecondary: '#A4B0B4',
  outline: '#7A888C',
  navIcon: '#A4B0B4',
  outlineVariant: '#404A4E',
  error: '#FFB4AB',
  errorContainer: '#93000A',
  onError: '#690005',
  success: '#34D399',
  successContainer: '#064E3B',
  white: '#FFFFFF',
  transparent: 'transparent',
  primaryShadow: 'rgba(52, 211, 153, 0.12)',
  card: '#1A1E22',
  divider: '#2C3236',
};

const baseTheme = {
  spacing: {
    unit: 8,
    gutter: 16,
    cardGap: 20,
    containerPadding: 24,
    sectionMargin: 32,
  },
  radius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 24,
    xxxl: 32,
    xxxxl: 40,
    full: 9999,
  },
  typography: {
    displayLg: {
      fontSize: 48,
      lineHeight: 56,
      fontWeight: '700' as const,
    },
    headlineLg: {
      fontSize: 32,
      lineHeight: 40,
      fontWeight: '600' as const,
    },
    headlineLgMobile: {
      fontSize: 28,
      lineHeight: 36,
      fontWeight: '600' as const,
    },
    titleMd: {
      fontSize: 18,
      lineHeight: 26,
      fontWeight: '600' as const,
    },
    bodyLg: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: '400' as const,
    },
    bodySm: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '400' as const,
    },
    labelCaps: {
      fontSize: 12,
      lineHeight: 16,
      letterSpacing: 0.6,
      fontWeight: '600' as const,
      textTransform: 'uppercase' as const,
    },
    monoData: {
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '500' as const,
    },
  },
  shadows: {
    soft: {
      shadowColor: '#10B981',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.08,
      shadowRadius: 30,
      elevation: 4,
    },
    premium: {
      shadowColor: '#10B981',
      shadowOffset: { width: 0, height: 20 },
      shadowOpacity: 0.08,
      shadowRadius: 50,
      elevation: 8,
    },
    nav: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 20,
      elevation: 10,
    },
  },
};

export const getTheme = (colorScheme: ColorSchemeName) => {
  const colors = colorScheme === 'dark' ? darkColors : lightColors;
  return {
    ...baseTheme,
    colors,
    isDark: colorScheme === 'dark',
  };
};

// Default export for backward compatibility (light theme)
export const theme = getTheme('light');

export type AppTheme = ReturnType<typeof getTheme>;
