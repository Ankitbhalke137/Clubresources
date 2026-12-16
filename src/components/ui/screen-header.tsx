import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, type AppColors } from '@/constants/theme';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Optional icon shown in a tinted square before the title. */
  icon?: LucideIcon;
  /** Optional trailing element (e.g. a count badge or action button). */
  right?: React.ReactNode;
}

/** Page header for tab screens (they render without a navigation header). */
export function ScreenHeader({ title, subtitle, icon: Icon, right }: ScreenHeaderProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 12 }]}>
      <View style={styles.inner}>
        <View style={styles.textWrap}>
          <View style={styles.titleRow}>
            {Icon && (
              <View style={styles.iconWrap}>
                <Icon size={18} color={c.brand} strokeWidth={2.2} />
              </View>
            )}
            <Text style={styles.title}>{title}</Text>
          </View>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

export interface SectionHeaderProps {
  title: string;
  /** Optional right-aligned link, e.g. "View all". */
  actionLabel?: string;
  onAction?: () => void;
}

/** Small heading above a group of cards/rows. */
export function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);

  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          hitSlop={8}
          style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
        >
          <Text style={styles.actionLabel}>{actionLabel}</Text>
          <ChevronRight size={15} color={c.brand} strokeWidth={2.6} />
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    wrapper: {
      paddingBottom: 14,
      backgroundColor: c.bg,
    },
    inner: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 12,
      paddingHorizontal: 20,
    },
    textWrap: {
      flex: 1,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    iconWrap: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: c.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 26,
      fontWeight: '800',
      color: c.text,
      letterSpacing: -0.6,
    },
    subtitle: {
      fontSize: 14,
      color: c.textSecondary,
      marginTop: 3,
    },
    right: {
      alignItems: 'flex-end',
      paddingBottom: 2,
    },
    sectionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: c.text,
      letterSpacing: -0.2,
    },
    action: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
    },
    actionPressed: {
      opacity: 0.6,
    },
    actionLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: c.brand,
    },
  });
