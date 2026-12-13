import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function AppLayout() {
  return (
    <Tabs>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ focused, color }: any) => (
            <MaterialCommunityIcons name={(focused ? 'home' : 'home-outline') as any} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="resources"
        options={{
          title: 'Resources',
          tabBarIcon: ({ focused, color }: any) => (
            <MaterialCommunityIcons name="package" size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Bookings',
          tabBarIcon: ({ focused, color }: any) => (
            <MaterialCommunityIcons name={(focused ? 'calendar' : 'calendar-outline') as any} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: 'Activity',
          tabBarIcon: ({ focused, color }: any) => (
            <MaterialCommunityIcons name={(focused ? 'clock' : 'clock-outline') as any} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused, color }: any) => (
            <MaterialCommunityIcons name={(focused ? 'account' : 'account-outline') as any} size={24} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
