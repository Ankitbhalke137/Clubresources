/**
 * App theme: fonts, spacing, and the light/dark color palette.
 *
 * All screens and UI components should read colors from `useAppColors()`
 * (see src/hooks/use-app-colors.ts) instead of hardcoding hex values, so the
 * app follows the device light/dark setting.
 */

import { Platform } from 'react-native';

export interface AppColors {
  // Surfaces
  bg: string;
  surface: string;
  surfaceAlt: string;
  // Text
  text: string;
  textBody: string;
  textSecondary: string;
  textMuted: string;
  onBrand: string;
  onGradient: string;
  gradientSubtext: string;
  // Lines
  border: string;
  borderLight: string;
  // Brand
  brand: string;
  brandDark: string;
  brandSoft: string;
  brandText: string;
  brandGradient: readonly [string, string];
  dangerGradient: readonly [string, string];
  // Status
  success: string;
  successSoft: string;
  successBorder: string;
  successText: string;
  warning: string;
  warningSoft: string;
  warningBorder: string;
  warningText: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  dangerText: string;
  infoSoft: string;
  infoText: string;
  campusSoft: string;
  campusText: string;
  accentPurple: string;
  accentPurpleSoft: string;
  // Dashboard stat cards
  statCampusBg: string;
  statCampusText: string;
  statCampusDot: string;
  statWarningBg: string;
  statWarningText: string;
  statWarningDot: string;
  statSuccessBg: string;
  statSuccessText: string;
  statSuccessDot: string;
  // Misc
  skeleton: string;
  shadow: string;
  gradient: readonly [string, string, string];
}

export const Palette: Record<'light' | 'dark', AppColors> = {
  light: {
    bg: '#f8fafc',
    surface: '#ffffff',
    surfaceAlt: '#f1f5f9',
    text: '#0f172a',
    textBody: '#334155',
    textSecondary: '#64748b',
    textMuted: '#94a3b8',
    onBrand: '#ffffff',
    onGradient: '#ffffff',
    gradientSubtext: '#bae6fd',
    border: '#e2e8f0',
    borderLight: '#f1f5f9',
    brand: '#0284c7',
    brandDark: '#0c4a6e',
    brandSoft: '#e0f2fe',
    brandText: '#0284c7',
    brandGradient: ['#0ea5e9', '#0369a1'],
    dangerGradient: ['#f87171', '#dc2626'],
    success: '#059669',
    successSoft: '#d1fae5',
    successBorder: '#67e8f9',
    successText: '#065f46',
    warning: '#d97706',
    warningSoft: '#fef3c7',
    warningBorder: '#fcd34d',
    warningText: '#92400e',
    danger: '#dc2626',
    dangerSoft: '#fee2e2',
    dangerBorder: '#fca5a5',
    dangerText: '#991b1b',
    infoSoft: '#dbeafe',
    infoText: '#1e40af',
    campusSoft: '#e0f2fe',
    campusText: '#0c4a6e',
    accentPurple: '#7c3aed',
    accentPurpleSoft: '#ede9fe',
    statCampusBg: '#f0f9ff',
    statCampusText: '#0369a1',
    statCampusDot: '#0284c7',
    statWarningBg: '#fffbeb',
    statWarningText: '#b45309',
    statWarningDot: '#d97706',
    statSuccessBg: '#f0fdf4',
    statSuccessText: '#15803d',
    statSuccessDot: '#15803d',
    skeleton: '#e2e8f0',
    shadow: '#000000',
    gradient: ['#0ea5e9', '#0284c7', '#0c4a6e'],
  },
  dark: {
    bg: '#0f172a',
    surface: '#1e293b',
    surfaceAlt: '#334155',
    text: '#f8fafc',
    textBody: '#cbd5e1',
    textSecondary: '#94a3b8',
    textMuted: '#64748b',
    onBrand: '#ffffff',
    onGradient: '#ffffff',
    gradientSubtext: '#bae6fd',
    border: '#334155',
    borderLight: '#1e293b',
    brand: '#0284c7',
    brandDark: '#0c4a6e',
    brandSoft: '#164e63',
    brandText: '#38bdf8',
    brandGradient: ['#0ea5e9', '#0369a1'],
    dangerGradient: ['#f87171', '#dc2626'],
    success: '#10b981',
    successSoft: '#064e3b',
    successBorder: '#0f766e',
    successText: '#6ee7b7',
    warning: '#f59e0b',
    warningSoft: '#451a03',
    warningBorder: '#92400e',
    warningText: '#fcd34d',
    danger: '#f87171',
    dangerSoft: '#450a0a',
    dangerBorder: '#991b1b',
    dangerText: '#fca5a5',
    infoSoft: '#1e3a8a',
    infoText: '#93c5fd',
    campusSoft: '#164e63',
    campusText: '#a5f3fc',
    accentPurple: '#a78bfa',
    accentPurpleSoft: '#2e1065',
    statCampusBg: '#0c4a6e',
    statCampusText: '#7dd3fc',
    statCampusDot: '#38bdf8',
    statWarningBg: '#451a03',
    statWarningText: '#fbbf24',
    statWarningDot: '#f59e0b',
    statSuccessBg: '#052e16',
    statSuccessText: '#4ade80',
    statSuccessDot: '#22c55e',
    skeleton: '#334155',
    shadow: '#000000',
    gradient: ['#0ea5e9', '#0284c7', '#0c4a6e'],
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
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

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/** Corner radii used across the app, from smallest control to pill. */
export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

/**
 * Cross-platform elevation: iOS shadow + Android elevation.
 * Spread into a StyleSheet entry, e.g. `...elevation(c, 'md')`.
 */
export function elevation(c: AppColors, level: 'sm' | 'md' | 'lg' = 'md') {
  const config = {
    sm: { height: 1, opacity: 0.05, radius: 3, android: 1 },
    md: { height: 4, opacity: 0.07, radius: 12, android: 3 },
    lg: { height: 10, opacity: 0.1, radius: 24, android: 8 },
  }[level];

  return {
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: config.height },
    shadowOpacity: config.opacity,
    shadowRadius: config.radius,
    elevation: config.android,
  };
}

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
