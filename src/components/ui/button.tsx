/**
 * @fileoverview Primary interactive button component with gradient surfaces and GSAP/spring feedback.
 */

import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { GsapPressable } from '@/components/ui/animated';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, elevation, type AppColors } from '@/constants/theme';

/**
 * Supported visual variants for {@link Button}.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';

/**
 * Supported button height and typography presets.
 */
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Props for {@link Button}.
 */
export interface ButtonProps extends Omit<PressableProps, 'children' | 'style' | 'onPress'> {
  /** Text label. `children` is accepted for backwards compatibility. */
  label?: string;
  /** Fallback label content when `label` is omitted. */
  children?: React.ReactNode;
  /** Press callback invoked when enabled and not loading. */
  onPress?: (e?: unknown) => void;
  /** Visual style variant. Defaults to `'primary'`. */
  variant?: ButtonVariant;
  /** Size preset (`'sm'`, `'md'`, or `'lg'`). Defaults to `'md'`. */
  size?: ButtonSize;
  /** Leading icon rendered before the label. */
  icon?: LucideIcon;
  /** Trailing icon rendered after the label. */
  trailingIcon?: LucideIcon;
  /** Replaces button content with a spinner and blocks interaction when `true`. */
  loading?: boolean;
  /** Stretches the button to fill its parent's horizontal axis. */
  fullWidth?: boolean;
  /** Optional container style overrides. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Maps a {@link ButtonVariant} to its background, border, text, and icon colors.
 *
 * @param variant - Button style variant.
 * @param c - Active theme palette.
 * @returns Color tokens for the requested variant.
 */
function variantColors(variant: ButtonVariant, c: AppColors) {
  switch (variant) {
    case 'secondary':
      return { background: c.surfaceAlt, border: c.border, text: c.text, icon: c.textBody };
    case 'outline':
      return { background: c.surface, border: c.border, text: c.textBody, icon: c.textSecondary };
    case 'ghost':
      return { background: 'transparent', border: 'transparent', text: c.textSecondary, icon: c.textSecondary };
    case 'danger':
      return { background: c.danger, border: 'rgba(255,255,255,0.22)', text: c.onBrand, icon: c.onBrand };
    case 'success':
      return { background: c.success, border: 'rgba(255,255,255,0.22)', text: c.onBrand, icon: c.onBrand };
    default:
      return { background: c.brand, border: 'rgba(255,255,255,0.22)', text: c.onBrand, icon: c.onBrand };
  }
}

/**
 * Tactile action button supporting gradients, leading/trailing icons, loading spinners,
 * and GSAP/Reanimated press-and-hover animations.
 *
 * @param props - Button configuration and accessibility props.
 * @returns An animated pressable button.
 */
export function Button({
  label,
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  trailingIcon: TrailingIcon,
  loading = false,
  fullWidth = false,
  disabled = false,
  style,
  ...props
}: ButtonProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const colors = variantColors(variant, c);
  const isDisabled = loading || disabled;
  const content = label ?? children;
  const spinnerColor =
    variant === 'primary' || variant === 'danger' || variant === 'success' ? c.onBrand : c.brand;
  const isGradient = variant === 'primary' || variant === 'danger';

  return (
    <GsapPressable
      onPress={isDisabled ? undefined : onPress}
      disabled={isDisabled}
      pressedScale={0.97}
      pressedOpacity={0.88}
      hoverScale={1.01}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.base,
        styles[size],
        isGradient ? styles.gradientBase : { backgroundColor: colors.background },
        { borderColor: colors.border },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}
      {...props}
    >
      {isGradient && (
        <LinearGradient
          pointerEvents="none"
          colors={variant === 'danger' ? c.dangerGradient : c.brandGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {loading ? (
        <ActivityIndicator color={spinnerColor} size="small" />
      ) : (
        <View style={styles.content}>
          {Icon && <Icon size={size === 'sm' ? 15 : 18} color={colors.icon} strokeWidth={2.2} />}
          <Text
            style={[
              styles.text,
              size === 'sm' ? styles.smText : size === 'lg' ? styles.lgText : styles.mdText,
              { color: colors.text },
            ]}
          >
            {content}
          </Text>
          {TrailingIcon && (
            <TrailingIcon size={size === 'sm' ? 15 : 18} color={colors.icon} strokeWidth={2.2} />
          )}
        </View>
      )}
    </GsapPressable>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    base: {
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: Radius.md,
      borderWidth: 1,
      paddingHorizontal: 18,
      overflow: 'hidden',
    },
    gradientBase: {
      backgroundColor: c.brand,
      ...elevation(c, 'md'),
      shadowColor: c.brand,
      shadowOpacity: 0.24,
    },
    sm: {
      minHeight: 40,
      borderRadius: Radius.sm,
      paddingHorizontal: 14,
    },
    md: {
      minHeight: 50,
    },
    lg: {
      minHeight: 56,
      borderRadius: Radius.lg,
    },
    fullWidth: {
      width: '100%',
      alignSelf: 'stretch',
    },
    disabled: {
      opacity: 0.5,
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    text: {
      textAlign: 'center',
      fontWeight: '700',
      letterSpacing: 0.2,
    },
    smText: {
      fontSize: 13,
    },
    mdText: {
      fontSize: 15,
    },
    lgText: {
      fontSize: 16,
    },
  });
