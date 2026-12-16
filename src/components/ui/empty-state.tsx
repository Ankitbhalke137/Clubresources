import { StyleSheet, Text, View } from 'react-native';
import { Inbox, type LucideIcon } from 'lucide-react-native';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Button } from '@/components/ui/button';
import type { AppColors } from '@/constants/theme';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
  actionIcon?: LucideIcon;
}

/** Friendly placeholder for empty lists and unselected scopes. */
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
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Icon size={26} color={c.brand} strokeWidth={1.9} />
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
    </View>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      paddingHorizontal: 32,
      paddingVertical: 36,
    },
    iconWrap: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: c.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: c.text,
      textAlign: 'center',
      letterSpacing: -0.2,
    },
    description: {
      fontSize: 14,
      color: c.textSecondary,
      marginTop: 6,
      textAlign: 'center',
      lineHeight: 20,
    },
    action: {
      marginTop: 16,
    },
  });
