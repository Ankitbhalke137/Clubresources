import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useStyles } from '@/hooks/use-app-colors';
import { Radius, elevation, type AppColors } from '@/constants/theme';

export interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  elevated?: boolean;
  /** Render the card as a pressable surface. */
  onPress?: () => void;
  accessibilityLabel?: string;
}

export function Card({
  children,
  style,
  padded = true,
  elevated = false,
  onPress,
  accessibilityLabel,
}: CardProps) {
  const styles = useStyles(makeStyles);
  const content = <>{children}</>;

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          styles.card,
          padded && styles.padded,
          elevated && styles.elevated,
          pressed && styles.pressed,
          style,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, padded && styles.padded, elevated && styles.elevated, style]}>
      {content}
    </View>
  );
}

export interface CardTextProps {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}

export function CardTitle({ children, style }: CardTextProps) {
  const styles = useStyles(makeStyles);
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function CardContent({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const styles = useStyles(makeStyles);
  return <View style={[styles.content, style]}>{children}</View>;
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    card: {
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      ...elevation(c, 'sm'),
    },
    elevated: {
      ...elevation(c, 'md'),
    },
    padded: {
      padding: 16,
    },
    pressed: {
      opacity: 0.9,
      transform: [{ scale: 0.995 }],
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: c.text,
      marginBottom: 12,
      letterSpacing: -0.2,
    },
    content: {
      marginBottom: 12,
    },
  });
