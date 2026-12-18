/**
 * @fileoverview Interactive filter pill component with GSAP/spring press feedback.
 */

import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { GsapPressable } from '@/components/ui/animated';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, elevation, type AppColors } from '@/constants/theme';

/**
 * Props for {@link Chip}.
 */
export interface ChipProps {
  /** Visible pill text. */
  label: string;
  /** Highlights the chip as the selected option when `true`. Defaults to `false`. */
  active?: boolean;
  /** Press callback fired when the user taps the chip. */
  onPress?: () => void;
  /** Optional leading icon. */
  icon?: LucideIcon;
  /** Optional trailing count pill, e.g. `Pending 3`. */
  count?: number;
  /** Additional container styles. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Compact interactive pill used for resource/booking status filters and duration presets.
 *
 * @param props - Label, active state, optional count, and press handler.
 * @returns An animated pressable filter chip.
 */
export function Chip({ label, active = false, onPress, icon: Icon, count, style }: ChipProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const tint = active ? c.onBrand : c.textSecondary;

  return (
    <GsapPressable
      onPress={onPress}
      pressedScale={0.95}
      pressedOpacity={0.88}
      hoverScale={1.03}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[
        styles.chip,
        active ? styles.chipActive : styles.chipIdle,
        style,
      ]}
    >
      {Icon && <Icon size={14} color={tint} strokeWidth={2.3} />}
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
      {typeof count === 'number' && (
        <View style={[styles.count, active ? styles.countActive : styles.countIdle]}>
          <Text style={[styles.countText, { color: tint }]}>{count}</Text>
        </View>
      )}
    </GsapPressable>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: Radius.pill,
      borderWidth: 1,
    },
    chipIdle: {
      backgroundColor: c.surface,
      borderColor: c.border,
    },
    chipActive: {
      backgroundColor: c.brand,
      borderColor: c.brand,
      ...elevation(c, 'sm'),
      shadowColor: c.brand,
      shadowOpacity: 0.28,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
      letterSpacing: 0.1,
    },
    count: {
      minWidth: 18,
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: Radius.pill,
      alignItems: 'center',
    },
    countIdle: {
      backgroundColor: c.surfaceAlt,
    },
    countActive: {
      backgroundColor: 'rgba(255,255,255,0.22)',
    },
    countText: {
      fontSize: 11,
      fontWeight: '800',
    },
  });
