import { View, StyleProp, ViewStyle } from 'react-native';
import { cn } from '@/lib/utils';

export interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

export function Skeleton({ width = '100%', height = 16, className, style }: SkeletonProps) {
  return (
    <View
      className={cn('bg-slate-200 rounded-lg overflow-hidden', className)}
      style={[{ width, height, borderRadius: 8 }, style]}
    />
  );
}
