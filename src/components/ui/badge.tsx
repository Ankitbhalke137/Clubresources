import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, type AppColors } from '@/constants/theme';

export type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'campus' | 'purple';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  /** Show a small colored dot before the label. */
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
}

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

export function Badge({ children, variant = 'default', dot = false, style }: BadgeProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const colors = variantColors(variant, c);

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      {dot && <View style={[styles.dot, { backgroundColor: colors.dot }]} />}
      <Text style={[styles.text, { color: colors.text }]}>{children}</Text>
    </View>
  );
}

const makeStyles = (_c: AppColors) =>
  StyleSheet.create({
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.pill,
      minHeight: 24,
      alignSelf: 'flex-start',
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    text: {
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
  });
