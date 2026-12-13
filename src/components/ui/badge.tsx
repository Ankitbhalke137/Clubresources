import { Text, View } from 'react-native';
import { cn } from '@/lib/utils';

type Variant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'campus';

interface BadgeProps {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
  style?: any;
}

const variantBase: Record<string, string> = {
  default: 'bg-slate-100 text-slate-700',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  campus: 'bg-campus-100 text-campus-900',
};

export function Badge({ children, variant = 'default', className, style }: BadgeProps) {
  return (
    <View
      className={cn(
        'flex-row items-center px-2.5 py-1 rounded-full min-h-[24px]',
        variantBase[variant],
        className,
      )}
      style={style}
    >
      <Text className={cn('text-[10px] font-bold uppercase', variantBase[variant])}>
        {children}
      </Text>
    </View>
  );
}
