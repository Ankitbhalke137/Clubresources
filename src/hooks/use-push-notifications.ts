/**
 * @fileoverview Hook that registers device push tokens and listens for token rotations once signed in.
 */

import { useEffect } from 'react';
import { Platform } from 'react-native';
import { isRunningInExpoGo } from 'expo';
import * as Notifications from 'expo-notifications';
import { api } from '@/lib/api';
import { registerForPushNotificationsAsync } from '@/lib/push';

/**
 * Registers the device for push notifications once a user is signed in and
 * keeps the server in sync whenever the Expo push token rotates.
 *
 * @remarks
 * Remote push notifications are unavailable in Expo Go on Android (removed in SDK 53),
 * so the listener is skipped there to avoid runtime errors during Expo Go development.
 *
 * @param enabled - Typically `Boolean(user)`; skips registration while signed out.
 */
export function usePushNotifications(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    void registerForPushNotificationsAsync().catch(() => {});

    // expo-notifications throws on Android in Expo Go — skip push listener there.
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
