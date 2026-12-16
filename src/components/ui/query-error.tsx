import { StyleSheet, View } from 'react-native';
import { AlertCircle, RotateCw } from 'lucide-react-native';
import { useStyles } from '@/hooks/use-app-colors';
import { EmptyState } from '@/components/ui/empty-state';
import type { AppColors } from '@/constants/theme';

type QueryErrorProps = {
  message?: string;
  onRetry?: () => void;
  title?: string;
};

/**
 * Error state for failed queries, with an optional retry action.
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
