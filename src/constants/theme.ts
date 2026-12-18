/**
 * @fileoverview Centralized design tokens: Burgundy Wine & Warm Pearl palettes, typography,
 * spacing, radii, and cross-platform elevation helpers.
 *
 * Combines a Warm Pearl canvas (`#FAF8F6`) with Deep Burgundy Wine (`#881337` / `#9F1239`),
 * Matte Obsidian accents (`#141012`), Sage Emerald (`#059669`), and Warm Amber (`#D97706`)—
 * with strictly zero blue and zero violet tones.
 */

import { Platform } from 'react-native';

/**
 * Semantic color contract implemented by both light and dark themes.
 */
export interface AppColors {
  // Surfaces
  /** Root screen background color (Warm Pearl in light, Obsidian in dark). */
  bg: string;
  /** Primary elevated card and sheet surface. */
  surface: string;
  /** Secondary muted surface for pills, inputs, and nested containers. */
  surfaceAlt: string;

  // Text
  /** Highest-contrast primary heading and metric text. */
  text: string;
  /** Standard body copy color. */
  textBody: string;
  /** Subtitles, metadata labels, and secondary copy. */
  textSecondary: string;
  /** Placeholders, timestamps, and disabled-state captions. */
  textMuted: string;
  /** Foreground text rendered on solid brand or danger buttons. */
  onBrand: string;
  /** Foreground text rendered over hero linear gradients. */
  onGradient: string;
  /** Muted subtitle text rendered over hero linear gradients. */
  gradientSubtext: string;

  // Lines
  /** Standard hairline border for cards and inputs. */
  border: string;
  /** Subtle internal divider inside cards and list items. */
  borderLight: string;

  // Brand (Burgundy Wine)
  /** Primary Burgundy Wine accent color. */
  brand: string;
  /** Deep Bordeaux shade for pressed/accented surfaces. */
  brandDark: string;
  /** Soft blush-pearl surface paired with `brandText`. */
  brandSoft: string;
  /** High-contrast Burgundy text safe for both light and dark themes. */
  brandText: string;
  /** Two-stop Burgundy gradient for primary buttons and active pills. */
  brandGradient: readonly [string, string];
  /** Two-stop gradient for destructive action buttons. */
  dangerGradient: readonly [string, string];
  /** Translucent glass fill used over gradient hero banners. */
  heroGlass: string;
  /** Translucent glass border used over gradient hero banners. */
  heroGlassBorder: string;

  // Interactive Card tokens (Light Warm Pearl & Burgundy Accent)
  /** Subtle two-stop Warm Pearl card surface gradient. */
  cardRosewoodGradient: readonly [string, string, string];
  /** Soft blush-tinted gradient for highlighted interactive cards (e.g. review alerts). */
  cardObsidianGradient: readonly [string, string];
  /** Subtle border around interactive cards. */
  cardDarkBorder: string;
  /** Primary high-contrast ink text inside interactive cards. */
  cardDarkText: string;
  /** Secondary muted text inside interactive cards. */
  cardDarkSubtext: string;
  /** Soft tinted icon/pill surface inside interactive cards. */
  cardDarkPill: string;

  // Status
  /** Semantic success accent (emerald). */
  success: string;
  /** Soft background tint for success badges and banners. */
  successSoft: string;
  /** Border accent for success containers. */
  successBorder: string;
  /** High-contrast success foreground text. */
  successText: string;
  /** Semantic warning accent (amber). */
  warning: string;
  /** Soft background tint for pending/warning badges and banners. */
  warningSoft: string;
  /** Border accent for warning containers. */
  warningBorder: string;
  /** High-contrast warning foreground text. */
  warningText: string;
  /** Semantic danger/error accent. */
  danger: string;
  /** Soft background tint for error banners and rejected badges. */
  dangerSoft: string;
  /** Border accent for error containers. */
  dangerBorder: string;
  /** High-contrast error foreground text. */
  dangerText: string;
  /** Soft info badge background (warm blush pearl). */
  infoSoft: string;
  /** High-contrast info badge text. */
  infoText: string;
  /** Soft campus badge background. */
  campusSoft: string;
  /** High-contrast campus badge text. */
  campusText: string;
  /** Warm burnished bronze accent for event-space resources (replaces violet). */
  accentPurple: string;
  /** Soft warm honey-bronze background paired with `accentPurple`. */
  accentPurpleSoft: string;

  // Dashboard stat cards
  /** Total bookings stat card background (Soft Blush Rose). */
  statCampusBg: string;
  /** Total bookings stat card text. */
  statCampusText: string;
  /** Total bookings stat card indicator dot. */
  statCampusDot: string;
  /** Pending stat card background (Soft Warm Amber). */
  statWarningBg: string;
  /** Pending stat card text. */
  statWarningText: string;
  /** Pending stat card indicator dot. */
  statWarningDot: string;
  /** Approved stat card background (Soft Sage Mint). */
  statSuccessBg: string;
  /** Approved stat card text. */
  statSuccessText: string;
  /** Approved stat card indicator dot. */
  statSuccessDot: string;

  // Misc
  /** Placeholder fill color for loading skeletons. */
  skeleton: string;
  /** Base shadow color used in {@link elevation}. */
  shadow: string;
  /** Three-stop Burgundy Wine diagonal hero gradient. */
  gradient: readonly [string, string, string];
}

/**
 * Burgundy Wine & Warm Pearl light and dark color palettes conforming to {@link AppColors}.
 */
export const Palette: Record<'light' | 'dark', AppColors> = {
  light: {
    bg: '#FAF8F6',
    surface: '#FFFFFF',
    surfaceAlt: '#F4ECEE',
    text: '#1C1416',
    textBody: '#3B2D31',
    textSecondary: '#6E5D62',
    textMuted: '#9B8B90',
    onBrand: '#FFFFFF',
    onGradient: '#FFFDFC',
    gradientSubtext: '#F7D3DB',
    border: '#EAE2DF',
    borderLight: '#F3ECEA',
    brand: '#881337',
    brandDark: '#4C0519',
    brandSoft: '#FDF2F4',
    brandText: '#881337',
    brandGradient: ['#9F1239', '#6B0F28'],
    dangerGradient: ['#E11D48', '#881337'],
    heroGlass: 'rgba(255,255,255,0.14)',
    heroGlassBorder: 'rgba(255,220,228,0.28)',
    cardRosewoodGradient: ['#FFFFFF', '#FDFBFA', '#FAF4F5'],
    cardObsidianGradient: ['#FFFDFC', '#FDF2F4'],
    cardDarkBorder: '#EAE0E2',
    cardDarkText: '#1C1416',
    cardDarkSubtext: '#6E5D62',
    cardDarkPill: '#F7ECEF',
    success: '#059669',
    successSoft: '#ECFDF5',
    successBorder: '#6EE7B7',
    successText: '#065F46',
    warning: '#D97706',
    warningSoft: '#FEF3C7',
    warningBorder: '#FCD34D',
    warningText: '#92400E',
    danger: '#DC2626',
    dangerSoft: '#FEF2F2',
    dangerBorder: '#FCA5A5',
    dangerText: '#991B1B',
    infoSoft: '#FDF2F4',
    infoText: '#6B0F28',
    campusSoft: '#FDF2F4',
    campusText: '#6B0F28',
    accentPurple: '#B45309',
    accentPurpleSoft: '#FEF3C7',
    statCampusBg: '#FDF2F4',
    statCampusText: '#881337',
    statCampusDot: '#9F1239',
    statWarningBg: '#FEF3C7',
    statWarningText: '#92400E',
    statWarningDot: '#D97706',
    statSuccessBg: '#ECFDF5',
    statSuccessText: '#065F46',
    statSuccessDot: '#059669',
    skeleton: '#EDE3E5',
    shadow: '#240810',
    gradient: ['#9F1239', '#730F2B', '#4C0519'],
  },
  dark: {
    bg: '#0B0809',
    surface: '#151012',
    surfaceAlt: '#231A1D',
    text: '#FDF8F7',
    textBody: '#E3D5D8',
    textSecondary: '#A89499',
    textMuted: '#756267',
    onBrand: '#FFFFFF',
    onGradient: '#FFFDFC',
    gradientSubtext: '#F7D3DB',
    border: '#2B1F23',
    borderLight: '#1E1518',
    brand: '#BE1E47',
    brandDark: '#4C0519',
    brandSoft: '#300C17',
    brandText: '#FDA4B8',
    brandGradient: ['#BE1E47', '#730F2B'],
    dangerGradient: ['#F43F5E', '#9F1239'],
    heroGlass: 'rgba(255,255,255,0.12)',
    heroGlassBorder: 'rgba(255,220,228,0.24)',
    cardRosewoodGradient: ['#171214', '#1C1417', '#26141A'],
    cardObsidianGradient: ['#151012', '#231318'],
    cardDarkBorder: '#332227',
    cardDarkText: '#FDF8F7',
    cardDarkSubtext: '#B39EA4',
    cardDarkPill: '#261A1E',
    success: '#10B981',
    successSoft: '#064E3B',
    successBorder: '#059669',
    successText: '#6EE7B7',
    warning: '#F59E0B',
    warningSoft: '#451A03',
    warningBorder: '#92400E',
    warningText: '#FCD34D',
    danger: '#F87171',
    dangerSoft: '#450A0A',
    dangerBorder: '#991B1B',
    dangerText: '#FCA5A5',
    infoSoft: '#300C17',
    infoText: '#FDA4B8',
    campusSoft: '#300C17',
    campusText: '#FECDD6',
    accentPurple: '#F59E0B',
    accentPurpleSoft: '#451A03',
    statCampusBg: '#2A0A14',
    statCampusText: '#FDA4B8',
    statCampusDot: '#E11D48',
    statWarningBg: '#451A03',
    statWarningText: '#FBBF24',
    statWarningDot: '#F59E0B',
    statSuccessBg: '#064E3B',
    statSuccessText: '#6EE7B7',
    statSuccessDot: '#34D399',
    skeleton: '#261C1F',
    shadow: '#000000',
    gradient: ['#881337', '#5E0C24', '#310512'],
  },
};

/**
 * Platform-appropriate font family tokens.
 */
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

/**
 * Base spacing scale in density-independent pixels.
 */
export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/**
 * Corner radii used across the app, from compact inputs to full pills.
 */
export const Radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

/**
 * Cross-platform shadow & elevation helper producing iOS shadow props and Android elevation.
 *
 * @param c - Active {@link AppColors} palette providing the shadow tint.
 * @param level - Elevation intensity (`'sm'`, `'md'`, or `'lg'`). Defaults to `'md'`.
 * @returns Style object safe to spread into a `StyleSheet.create(...)` definition.
 */
export function elevation(c: AppColors, level: 'sm' | 'md' | 'lg' = 'md') {
  const config = {
    sm: { height: 2, opacity: 0.07, radius: 8, android: 2 },
    md: { height: 6, opacity: 0.12, radius: 16, android: 5 },
    lg: { height: 12, opacity: 0.2, radius: 28, android: 10 },
  }[level];

  return {
    shadowColor: c.shadow,
    shadowOffset: { width: 0, height: config.height },
    shadowOpacity: config.opacity,
    shadowRadius: config.radius,
    elevation: config.android,
  };
}

/** Default bottom inset reserved for native tab bars. */
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;

/** Maximum readable page width on tablets and desktop Web viewports. */
export const MaxContentWidth = 800;
