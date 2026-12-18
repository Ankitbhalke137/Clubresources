/**
 * @fileoverview Screen and section header components with subtle GSAP entrance polish.
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GsapReveal } from '@/components/ui/animated';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, type AppColors } from '@/constants/theme';

/**
 * Props for {@link ScreenHeader}.
 */
export interface ScreenHeaderProps {
  /** Primary screen title. */
  title: string;
  /** Optional secondary subtitle (e.g. active campus name). */
  subtitle?: string;
  /** Optional icon shown in a tinted badge before the title. */
  icon?: LucideIcon;
  /** Optional trailing element (e.g. a count badge or action button). */
  right?: React.ReactNode;
}

/**
 * Top page header for tab screens that render without a native navigation header.
 *
 * @param props - Title, optional subtitle, icon, and right accessory slot.
 * @returns A safe-area-aware screen header with a subtle entrance animation.
 */
export function ScreenHeader({ title, subtitle, icon: Icon, right }: ScreenHeaderProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 12 }]}>
      <GsapReveal y={-8} scale={1} duration={0.34} style={styles.inner}>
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
      </GsapReveal>
    </View>
  );
}

/**
 * Props for {@link SectionHeader}.
 */
export interface SectionHeaderProps {
  /** Section heading label. */
  title: string;
  /** Optional right-aligned link label, e.g. `"View all"`. */
  actionLabel?: string;
  /** Callback invoked when the optional action link is pressed. */
  onAction?: () => void;
}

/**
 * Compact heading row placed above grouped cards or list sections.
 *
 * @param props - Heading title and optional trailing action link.
 * @returns A horizontal section title bar.
 */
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
      width: 36,
      height: 36,
      borderRadius: 12,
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
      marginTop: 4,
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
