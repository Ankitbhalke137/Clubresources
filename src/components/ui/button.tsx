import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, elevation, type AppColors } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style' | 'onPress'> {
  /** Text label. `children` is accepted for backwards compatibility. */
  label?: string;
  children?: React.ReactNode;
  onPress?: (e?: any) => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon rendered before the label. */
  icon?: LucideIcon;
  /** Trailing icon rendered after the label. */
  trailingIcon?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

function variantColors(variant: ButtonVariant, c: AppColors) {
  switch (variant) {
    case 'secondary':
      return { background: c.surfaceAlt, border: 'transparent', text: c.text, icon: c.textBody };
    case 'outline':
      return { background: 'transparent', border: c.border, text: c.textBody, icon: c.textSecondary };
    case 'ghost':
      return { background: 'transparent', border: 'transparent', text: c.textSecondary, icon: c.textSecondary };
    case 'danger':
      return { background: c.danger, border: 'transparent', text: c.onBrand, icon: c.onBrand };
    case 'success':
      return { background: c.success, border: 'transparent', text: c.onBrand, icon: c.onBrand };
    default:
      return { background: c.brand, border: 'transparent', text: c.onBrand, icon: c.onBrand };
  }
}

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
    <Pressable
      onPress={isDisabled ? undefined : onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        styles[size],
        isGradient ? styles.gradientBase : { backgroundColor: colors.background },
        { borderColor: colors.border },
        fullWidth && styles.fullWidth,
        pressed && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
      {...props}
    >
      {isGradient && (
        <LinearGradient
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
    </Pressable>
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
      ...elevation(c, 'sm'),
      shadowOpacity: 0.18,
    },
    sm: {
      minHeight: 40,
      borderRadius: Radius.sm,
      paddingHorizontal: 14,
    },
    md: {
      minHeight: 52,
    },
    lg: {
      minHeight: 58,
      borderRadius: Radius.lg,
    },
    fullWidth: {
      width: '100%',
      alignSelf: 'stretch',
    },
    pressed: {
      opacity: 0.88,
      transform: [{ scale: 0.99 }],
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
