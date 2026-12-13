import { Pressable, Text, StyleProp, ViewStyle } from 'react-native';
import type { PressableProps } from 'react-native';
import { cn } from '@/lib/utils';

export interface ButtonProps extends Omit<PressableProps, 'onPress' | 'style'> {
  children: React.ReactNode;
  onPress?: (e?: any) => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  className?: string;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  loading?: boolean;
}

const variantBase: Record<string, string> = {
  primary: 'bg-campus-600 text-white active:opacity-90 disabled:opacity-50',
  secondary: 'bg-[#f1f5f9] text-slate-900 active:opacity-80 disabled:opacity-50',
  outline: 'border border-slate-300 bg-transparent text-slate-700 active:bg-slate-100 disabled:opacity-50',
  ghost: 'text-slate-600 active:bg-slate-100 disabled:opacity-50',
  danger: 'bg-red-600 text-white active:opacity-90 disabled:opacity-50',
};

export function Button({
  children,
  onPress,
  variant = 'primary',
  className,
  style,
  disabled = false,
  loading = false,
  ...props
}: ButtonProps) {
  return (
    <Pressable
      onPress={loading || disabled ? undefined : onPress}
      disabled={loading || disabled}
      className={cn(
        'items-center justify-center rounded-xl text-sm font-semibold min-h-[52px] px-4',
        variantBase[variant],
        className,
      )}
      style={style}
      {...props}
    >
      <Text className={cn('text-center', variantBase[variant].includes('text-white') ? 'text-white' : '')}>
        {loading ? 'Loading...' : children}
      </Text>
    </Pressable>
  );
}
