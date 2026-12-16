import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, type AppColors } from '@/constants/theme';

export interface ChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: LucideIcon;
  /** Optional trailing count, e.g. "Pending 3". */
  count?: number;
  style?: StyleProp<ViewStyle>;
}

/** Compact pill used for filters and switchers. */
export function Chip({ label, active = false, onPress, icon: Icon, count, style }: ChipProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const tint = active ? c.onBrand : c.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => [
        styles.chip,
        active ? styles.chipActive : styles.chipIdle,
        pressed && styles.pressed,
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
    </Pressable>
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
    },
    pressed: {
      opacity: 0.85,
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
