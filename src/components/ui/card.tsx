import { Text, View, TextStyle, ViewStyle } from 'react-native';
import { cn } from '@/lib/utils';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  style?: ViewStyle;
  padded?: boolean;
}

export function Card({ children, className, style, padded = true }: CardProps) {
  return (
    <View
      className={cn(
        'rounded-2xl border border-slate-200 bg-white shadow-sm',
        className,
      )}
      style={[
        {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.05,
          shadowRadius: 4,
          elevation: 1,
          ...(padded ? { padding: 16 } : {}),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
  style?: ViewStyle;
}

export function CardHeader({ children, className, style }: CardHeaderProps) {
  return (
    <View
      className={cn('flex-row items-center justify-between mb-3', className)}
      style={style}
    >
      {children}
    </View>
  );
}

export interface CardTitleProps {
  children: React.ReactNode;
  className?: string;
  style?: TextStyle;
}

export function CardTitle({ children, className, style }: CardTitleProps) {
  return (
    <Text className={cn('text-lg font-bold text-slate-900', className)} style={style}>
      {children}
    </Text>
  );
}

export interface CardContentProps {
  children: React.ReactNode;
  className?: string;
  style?: ViewStyle;
}

export function CardContent({ children, className, style }: CardContentProps) {
  return (
    <View className={cn('mb-3', className)} style={style}>
      {children}
    </View>
  );
}

export interface CardFooterProps {
  children: React.ReactNode;
  className?: string;
  style?: ViewStyle;
}

export function CardFooter({ children, className, style }: CardContentProps) {
  return (
    <View className={cn('flex-row items-center justify-between mt-3', className)} style={style}>
      {children}
    </View>
  );
}
