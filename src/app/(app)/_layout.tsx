import { Tabs } from 'expo-router';
import {
  CalendarDays,
  Clock,
  LayoutDashboard,
  Package,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import type { ColorValue } from 'react-native';
import { useAppColors } from '@/hooks/use-app-colors';

/**
 * The tab bar passes a `ColorValue` (which may be null or a packed number);
 * the icon only accepts a string / native color.
 */
const toIconColor = (color: ColorValue): string | undefined =>
  typeof color === 'string' ? color : undefined;

function tabIcon(Icon: LucideIcon) {
  return function TabBarIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <Icon size={22} color={toIconColor(color)} strokeWidth={focused ? 2.4 : 1.9} />;
  };
}

export default function AppLayout() {
  const c = useAppColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.brand,
        tabBarInactiveTintColor: c.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: tabIcon(LayoutDashboard) }} />
      <Tabs.Screen name="resources" options={{ title: 'Resources', tabBarIcon: tabIcon(Package) }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: tabIcon(CalendarDays) }} />
      <Tabs.Screen name="activity" options={{ title: 'Activity', tabBarIcon: tabIcon(Clock) }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon(UserRound) }} />
    </Tabs>
  );
}
