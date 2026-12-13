import { TextInput, Text, View, ViewStyle } from 'react-native';
import { cn } from '@/lib/utils';

export interface InputProps extends Omit<React.ComponentProps<typeof TextInput>, 'style'> {
  label?: string;
  error?: string;
  className?: string;
  style?: ViewStyle;
  secureTextEntry?: boolean;
}

export function Input({
  label,
  error,
  className,
  style,
  secureTextEntry,
  ...props
}: InputProps) {
  return (
    <View className='mb-4'>
      {label && (
        <Text className='text-sm font-semibold text-slate-700 mb-1.5'>{label}</Text>
      )}
      <TextInput
        className={cn(
          'bg-slate-50 border border-slate-200 rounded-lg px-3 py-3 text-slate-900 text-sm min-h-[52px]',
          className,
        )}
        style={style}
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
        {...props}
      />
      {error && (
        <Text className='text-xs text-red-600 mt-1'>{error}</Text>
      )}
    </View>
  );
}
