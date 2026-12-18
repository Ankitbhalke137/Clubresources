/**
 * @fileoverview Standardized query failure view with optional retry action.
 */

import { StyleSheet, View } from 'react-native';
import { AlertCircle, RotateCw } from 'lucide-react-native';
import { EmptyState } from '@/components/ui/empty-state';
import { useStyles } from '@/hooks/use-app-colors';
import type { AppColors } from '@/constants/theme';

/**
 * Props for {@link QueryError}.
 */
export interface QueryErrorProps {
  /** Human-readable error message surfaced from a failed query. */
  message?: string;
  /** Optional callback triggered by the "Try again" button. */
  onRetry?: () => void;
  /** Custom error heading. Defaults to `'Something went wrong'`. */
  title?: string;
}

/**
 * Error state for failed React Query requests, pairing {@link EmptyState} with a retry CTA.
 *
 * @param props - Error message, optional retry handler, and heading title.
 * @returns A centered error recovery card.
 */
export function QueryError({ message, onRetry, title = 'Something went wrong' }: QueryErrorProps) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.container}>
      <EmptyState
        icon={AlertCircle}
        title={title}
        description={message || 'Check your connection and try again.'}
        actionLabel={onRetry ? 'Try again' : undefined}
        onAction={onRetry}
        actionIcon={RotateCw}
      />
    </View>
  );
}

const makeStyles = (_c: AppColors) =>
  StyleSheet.create({
    container: {
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      paddingTop: 24,
    },
  });
