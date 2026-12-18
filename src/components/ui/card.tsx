/**
 * @fileoverview Surface card primitives with optional GSAP entrance and tactile press physics.
 */

import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { GsapPressable, GsapReveal } from '@/components/ui/animated';
import { useStyles } from '@/hooks/use-app-colors';
import { Radius, elevation, type AppColors } from '@/constants/theme';

/**
 * Props for {@link Card}.
 */
export interface CardProps {
  /** Card body content. */
  children: React.ReactNode;
  /** Additional style overrides for the card container. */
  style?: StyleProp<ViewStyle>;
  /** Applies internal padding (`16`) when `true`. Defaults to `true`. */
  padded?: boolean;
  /** Raises shadow/elevation from `'sm'` to `'md'`. Defaults to `false`. */
  elevated?: boolean;
  /** Render the card as an interactive pressable surface with GSAP/spring scale. */
  onPress?: () => void;
  /** Optional entrance animation when mounting. Defaults to `false`. */
  animated?: boolean;
  /** Optional stagger index used when `animated` is `true`. */
  index?: number;
  /** Accessibility label when `onPress` is provided. */
  accessibilityLabel?: string;
}

/**
 * Versatile surface container used across dashboard sections, booking items, and auth forms.
 *
 * @param props - Surface layout, elevation, interaction, and entrance options.
 * @returns A static or interactive card container.
 */
export function Card({
  children,
  style,
  padded = true,
  elevated = false,
  onPress,
  animated = false,
  index = 0,
  accessibilityLabel,
}: CardProps) {
  const styles = useStyles(makeStyles);

  const surface = onPress ? (
    <GsapPressable
      onPress={onPress}
      pressedScale={0.985}
      pressedOpacity={0.92}
      hoverScale={1.008}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        padded && styles.padded,
        elevated && styles.elevated,
        style,
      ]}
    >
      {children}
    </GsapPressable>
  ) : (
    <View style={[styles.card, padded && styles.padded, elevated && styles.elevated, style]}>
      {children}
    </View>
  );

  if (animated) {
    return <GsapReveal index={index}>{surface}</GsapReveal>;
  }

  return surface;
}

/**
 * Props for {@link CardTitle}.
 */
export interface CardTextProps {
  /** Heading text content. */
  children: React.ReactNode;
  /** Optional text style overrides. */
  style?: StyleProp<TextStyle>;
}

/**
 * Standard bold title rendered at the top of a {@link Card}.
 *
 * @param props - Heading children and optional style.
 * @returns A themed `<Text>` heading.
 */
export function CardTitle({ children, style }: CardTextProps) {
  const styles = useStyles(makeStyles);
  return <Text style={[styles.title, style]}>{children}</Text>;
}

/**
 * Standard spaced content wrapper inside a {@link Card}.
 *
 * @param props - Content children and optional style.
 * @returns A spaced `<View>` container.
 */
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
