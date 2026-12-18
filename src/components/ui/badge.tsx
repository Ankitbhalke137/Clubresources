/**
 * @fileoverview Semantic status pill badge with optional live-pulsing indicator dot.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { GsapPulseDot } from '@/components/ui/animated';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, type AppColors } from '@/constants/theme';

/**
 * Visual color variants supported by {@link Badge}.
 */
export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'campus' | 'purple';

/**
 * Props for {@link Badge}.
 */
export interface BadgeProps {
  /** Text or inline elements displayed inside the pill. */
  children: React.ReactNode;
  /** Semantic color variant. Defaults to `'default'`. */
  variant?: BadgeVariant;
  /** Show a small colored dot before the label. */
  dot?: boolean;
  /** Animate the indicator dot with a gentle breathing pulse (defaults to `true` for `'warning'` and `'success'`). */
  pulse?: boolean;
  /** Additional container styles. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Resolves background, foreground text, and indicator dot colors for a given badge variant.
 *
 * @param variant - Semantic badge style variant.
 * @param c - Active theme color palette.
 * @returns Resolved `{ bg, text, dot }` color tuple.
 */
function variantColors(variant: BadgeVariant, c: AppColors): { bg: string; text: string; dot: string } {
  switch (variant) {
    case 'success':
      return { bg: c.successSoft, text: c.successText, dot: c.success };
    case 'warning':
      return { bg: c.warningSoft, text: c.warningText, dot: c.warning };
    case 'danger':
      return { bg: c.dangerSoft, text: c.dangerText, dot: c.danger };
    case 'info':
      return { bg: c.infoSoft, text: c.infoText, dot: c.brand };
    case 'campus':
      return { bg: c.campusSoft, text: c.campusText, dot: c.brand };
    case 'purple':
      return { bg: c.accentPurpleSoft, text: c.accentPurple, dot: c.accentPurple };
    default:
      return { bg: c.surfaceAlt, text: c.textBody, dot: c.textMuted };
  }
}

/**
 * Compact status pill used for booking statuses, resource availability, and role tags.
 *
 * @param props - Variant, optional dot indicator, and children.
 * @returns A styled pill badge.
 */
export function Badge({ children, variant = 'default', dot = false, pulse, style }: BadgeProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const colors = variantColors(variant, c);

  // Active/pending statuses breathe subtly by default so live states stand out at a glance.
  const shouldPulse = pulse ?? (variant === 'warning' || variant === 'success');

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      {dot && <GsapPulseDot color={colors.dot} size={6} pulse={shouldPulse} />}
      <Text style={[styles.text, { color: colors.text }]}>{children}</Text>
    </View>
  );
}

const makeStyles = (_c: AppColors) =>
  StyleSheet.create({
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.pill,
      minHeight: 24,
      alignSelf: 'flex-start',
    },
    text: {
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.45,
    },
  });
