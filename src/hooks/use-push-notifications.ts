import { useEffect } from 'react';
import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Notifications from 'expo-notifications';
import { api } from '@/lib/api';
import { registerForPushNotificationsAsync } from '@/lib/push';

/**
 * Registers the device for push notifications once a user is signed in and
 * keeps the server in sync when the push token rotates.
 *
 * Note: remote (push) notifications are not available in Expo Go on Android
 * (removed in SDK 53). The listener is skipped there so the app doesn't
 * crash while developing in Expo Go — use a development build for real push.
 */
export function usePushNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    void registerForPushNotificationsAsync().catch(() => {});

    // expo-notifications throws on Android in Expo Go — skip push there.
    if (Platform.OS === 'android' && isRunningInExpoGo()) {
      return undefined;
    }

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
