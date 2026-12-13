import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { api } from '@/lib/api';
import { registerForPushNotificationsAsync } from '@/lib/push';

/**
 * Registers the device for push notifications once a user is signed in and
 * keeps the server in sync when the push token rotates.
 */
export function usePushNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    void registerForPushNotificationsAsync().catch(() => {});

    const subscription = Notifications.addPushTokenListener(async (token) => {
      try {
        await api.post('/push/register', { token: token.data, platform: Platform.OS });
      } catch {
        // Best effort — retried on next app launch.
      }
    });

    return () => subscription.remove();
  }, [enabled]);
}
