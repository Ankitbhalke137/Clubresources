/**
 * @fileoverview Bottom tab navigator configuration for authenticated `(app)` routes.
 */

import { StyleSheet, View, type ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import {
  CalendarDays,
  Clock,
  LayoutDashboard,
  Package,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useAppColors } from '@/hooks/use-app-colors';
import { Radius, elevation } from '@/constants/theme';

/**
 * Normalizes React Navigation's `ColorValue` into a string accepted by Lucide icons.
 *
 * @param color - Color value provided by the tab bar theme.
 * @returns String hex/rgba color, or `undefined` when non-string.
 */
const toIconColor = (color: ColorValue): string | undefined =>
  typeof color === 'string' ? color : undefined;

/**
 * Builds a tab bar icon renderer with a subtle active pill highlight behind the focused icon.
 *
 * @param Icon - Lucide icon component representing the tab.
 * @returns A tab bar icon render callback compatible with `Tabs.Screen`.
 */
function tabIcon(Icon: LucideIcon) {
  return function TabBarIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    const c = useAppColors();
    return (
      <View style={[styles.iconPill, focused && { backgroundColor: c.brandSoft }]}>
        <Icon size={20} color={toIconColor(color)} strokeWidth={focused ? 2.4 : 1.9} />
      </View>
    );
  };
}

/**
 * Main authenticated five-tab navigation shell (`Dashboard`, `Resources`, `Bookings`, `Activity`, `Profile`).
 *
 * @returns The configured Expo Router `<Tabs />` navigator.
 */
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
          paddingTop: 4,
          ...elevation(c, 'sm'),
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

const styles = StyleSheet.create({
  iconPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
