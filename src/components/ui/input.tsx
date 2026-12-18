/**
 * @fileoverview Accessible text input with leading icon, password visibility toggle, and focus styling.
 */

import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { AlertCircle, Eye, EyeOff, type LucideIcon } from 'lucide-react-native';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { Radius, elevation, type AppColors } from '@/constants/theme';

/**
 * Props for {@link Input}.
 */
export interface InputProps extends Omit<React.ComponentProps<typeof TextInput>, 'style'> {
  /** Field label displayed above the input box. */
  label?: string;
  /** Validation error message; switches the border to danger tint when present. */
  error?: string;
  /** Helper caption rendered beneath the field when `error` is empty. */
  hint?: string;
  /** Leading icon inside the field. */
  icon?: LucideIcon;
  /** Custom trailing element (e.g. a clear button), rendered before the password toggle. */
  right?: React.ReactNode;
  /** Style for the text input itself. */
  style?: StyleProp<TextStyle>;
  /** Style for the outer wrapper (e.g. margins between fields). */
  containerStyle?: StyleProp<ViewStyle>;
}

/**
 * Themed form input supporting icons, focus highlights, error/hint messages,
 * and automatic password reveal toggling.
 *
 * @param props - Input configuration and standard React Native `TextInput` props.
 * @returns A labeled, accessible form field.
 */
export function Input({
  label,
  error,
  hint,
  icon: Icon,
  right,
  style,
  containerStyle,
  secureTextEntry,
  onFocus,
  onBlur,
  editable = true,
  ...props
}: InputProps) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isPassword = Boolean(secureTextEntry);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.field,
          focused && styles.fieldFocused,
          Boolean(error) && styles.fieldError,
          !editable && styles.fieldDisabled,
        ]}
      >
        {Icon && (
          <Icon size={18} color={focused ? c.brand : c.textMuted} strokeWidth={2} />
        )}
        <TextInput
          style={[styles.input, style]}
          secureTextEntry={isPassword && !revealed}
          placeholderTextColor={c.textMuted}
          selectionColor={c.brand}
          cursorColor={c.brand}
          editable={editable}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {right}
        {isPassword && (
          <Pressable
            onPress={() => setRevealed((v) => !v)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
          >
            {revealed ? (
              <EyeOff size={18} color={c.textMuted} />
            ) : (
              <Eye size={18} color={c.textMuted} />
            )}
          </Pressable>
        )}
      </View>
      {error ? (
        <View style={styles.messageRow}>
          <AlertCircle size={13} color={c.danger} strokeWidth={2.4} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    container: {
      marginBottom: 16,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
      color: c.textBody,
      marginBottom: 7,
      letterSpacing: 0.2,
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: c.bg,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: Radius.md,
      paddingHorizontal: 14,
      minHeight: 52,
    },
    fieldFocused: {
      borderColor: c.brand,
      backgroundColor: c.surface,
      ...elevation(c, 'sm'),
      shadowColor: c.brand,
      shadowOpacity: 0.14,
    },
    fieldError: {
      borderColor: c.danger,
    },
    fieldDisabled: {
      opacity: 0.6,
    },
    input: {
      flex: 1,
      paddingVertical: 13,
      fontSize: 15,
      color: c.text,
      minHeight: 48,
    },
    messageRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 6,
    },
    error: {
      flex: 1,
      fontSize: 12,
      fontWeight: '600',
      color: c.danger,
    },
    hint: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 6,
    },
  });
