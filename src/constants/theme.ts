/**
 * PocketBook design system — premium notebook-finance UI tokens.
 */

import { Platform } from 'react-native';

export const AppTheme = {
  colors: {
    navy: '#0B1F3A',
    deepNavy: '#061426',
    gold: '#D4A017',
    softGold: '#F2C94C',
    cream: '#FFF8EA',
    card: '#FFFFFF',
    background: '#F7F2E8',
    text: '#111827',
    textSecondary: '#6B7280',
    textMuted: '#9CA3AF',
    success: '#16A34A',
    successLight: '#DCFCE7',
    danger: '#DC2626',
    dangerLight: '#FEE2E2',
    border: '#E5E7EB',
    // semantic aliases (used across the app)
    primary: '#0B1F3A',
    primaryLight: '#FFF8EA',
    income: '#16A34A',
    incomeLight: '#DCFCE7',
    expense: '#DC2626',
    expenseLight: '#FEE2E2',
    warning: '#D4A017',
    warningLight: '#FEF9C3',
    shadow: 'rgba(11, 31, 58, 0.1)',
    overlay: 'rgba(6, 20, 38, 0.45)',
    gradientStart: '#0B1F3A',
    gradientEnd: '#061426',
    goldMuted: 'rgba(212, 160, 23, 0.14)',
    navyMuted: 'rgba(11, 31, 58, 0.08)',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  radius: {
    sm: 10,
    md: 14,
    lg: 18,
    xl: 22,
    xxl: 28,
    full: 999,
  },
  typography: {
    title: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.6, lineHeight: 34 },
    heading: { fontSize: 20, fontWeight: '600' as const, letterSpacing: -0.3, lineHeight: 26 },
    body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
    bodyMedium: { fontSize: 16, fontWeight: '500' as const, lineHeight: 22 },
    caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
    captionMedium: { fontSize: 13, fontWeight: '600' as const, lineHeight: 18 },
    label: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16, letterSpacing: 0.4 },
    amount: { fontSize: 34, fontWeight: '700' as const, letterSpacing: -0.8, lineHeight: 40 },
    amountSmall: { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.2, lineHeight: 22 },
  },
  layout: {
    screenPaddingX: 20,
    tabBarHeight: 56,
    maxContentWidth: 800,
  },
} as const;

export const Shadows = {
  card: Platform.select({
    ios: {
      shadowColor: AppTheme.colors.navy,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: { elevation: 4 },
    default: {},
  }),
  soft: Platform.select({
    ios: {
      shadowColor: AppTheme.colors.navy,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: { elevation: 2 },
    default: {},
  }),
  tabBar: Platform.select({
    ios: {
      shadowColor: AppTheme.colors.navy,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: { elevation: 8 },
    default: {},
  }),
};

/** @deprecated Web template colors — kept for legacy web components */
export const Colors = {
  light: {
    text: AppTheme.colors.text,
    background: AppTheme.colors.background,
    backgroundElement: AppTheme.colors.cream,
    backgroundSelected: AppTheme.colors.border,
    textSecondary: AppTheme.colors.textSecondary,
  },
  dark: {
    text: '#ffffff',
    background: AppTheme.colors.deepNavy,
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

/** @deprecated Use AppTheme.spacing */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = AppTheme.layout.maxContentWidth;
