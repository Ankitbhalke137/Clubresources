/**
 * @fileoverview Empty state placeholder with GSAP entrance and subtle icon halo.
 */

import { StyleSheet, Text, View } from 'react-native';
import { Inbox, type LucideIcon } from 'lucide-react-native';
import { GsapReveal } from '@/components/ui/animated';
import { Button } from '@/components/ui/button';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import type { AppColors } from '@/constants/theme';

/**
 * Props for {@link EmptyState}.
 */
export interface EmptyStateProps {
  /** Headline summarizing the empty or unselected state. */
  title: string;
  /** Helpful explanatory copy or next-step guidance. */
  description?: string;
  /** Center icon displayed in the circular halo. Defaults to `Inbox`. */
  icon?: LucideIcon;
  /** Optional call-to-action button label. */
  actionLabel?: string;
  /** Callback invoked when the optional action button is pressed. */
  onAction?: () => void;
  /** Optional leading icon rendered inside the action button. */
  actionIcon?: LucideIcon;
}

/**
 * Friendly placeholder for empty lists, search misses, and unselected campus scopes.
 *
 * @param props - Title, optional description, icon, and call-to-action button props.
 * @returns An animated empty-state block.
 */
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  actionLabel,
  onAction,
  actionIcon,
}: EmptyStateProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);

  return (
    <GsapReveal y={16} scale={0.96} style={styles.container}>
      <View style={styles.iconRing}>
        <View style={styles.iconWrap}>
          <Icon size={26} color={c.brand} strokeWidth={1.9} />
        </View>
      </View>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          icon={actionIcon}
          onPress={onAction}
          variant="secondary"
          size="sm"
          style={styles.action}
        />
      ) : null}
    </GsapReveal>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      paddingHorizontal: 32,
      paddingVertical: 40,
    },
    iconRing: {
      width: 76,
      height: 76,
      borderRadius: 38,
      backgroundColor: c.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 16,
      borderWidth: 1,
      borderColor: c.borderLight,
    },
    iconWrap: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: c.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      fontSize: 18,
      fontWeight: '800',
      color: c.text,
      textAlign: 'center',
      letterSpacing: -0.3,
    },
    description: {
      fontSize: 14,
      color: c.textSecondary,
      marginTop: 6,
      textAlign: 'center',
      lineHeight: 20,
      maxWidth: 320,
    },
    action: {
      marginTop: 18,
    },
  });
