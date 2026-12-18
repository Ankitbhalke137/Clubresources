/**
 * @fileoverview Background EAS OTA update checker and user prompt component.
 */

import { useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';
import * as Updates from 'expo-updates';

/**
 * Checks for OTA (EAS Update) releases on launch and whenever the app returns
 * to the foreground. When a new release is available it prompts the user to
 * install it immediately without waiting for an app-store update.
 *
 * @returns `null` (renders no UI directly; presents native `Alert` dialogs).
 */
export function UpdatePrompt() {
  const { isUpdateAvailable, isUpdatePending } = Updates.useUpdates();
  // Prevents showing duplicate prompts while an alert is already open or deferred.
  const askedRef = useRef(false);

  useEffect(() => {
    if (!Updates.isEnabled) return;

    const check = async () => {
      try {
        await Updates.checkForUpdateAsync();
      } catch {
        // Offline, development mode, or no update service — ignore silently.
      }
    };

    void check();

    // Re-check whenever the user foregrounds the app from the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void check();
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!Updates.isEnabled || askedRef.current) return;

    if (isUpdatePending) {
      askedRef.current = true;
      Alert.alert(
        'Update ready',
        'The latest version has been downloaded. Restart now to use it.',
        [
          { text: 'Later', style: 'cancel', onPress: () => { askedRef.current = false; } },
          { text: 'Restart now', onPress: () => void Updates.reloadAsync() },
        ],
        { cancelable: false }
      );
      return;
    }

    if (isUpdateAvailable) {
      askedRef.current = true;
      Alert.alert(
        'Update available',
        'A new version of the app is ready to install. Update now to get the latest changes.',
        [
          { text: 'Later', style: 'cancel', onPress: () => { askedRef.current = false; } },
          {
            text: 'Update now',
            onPress: async () => {
              try {
                await Updates.fetchUpdateAsync();
                await Updates.reloadAsync();
              } catch {
                askedRef.current = false;
                Alert.alert('Update failed', 'Could not download the update. Please try again later.');
              }
            },
          },
        ],
        { cancelable: false }
      );
    }
  }, [isUpdateAvailable, isUpdatePending]);

  return null;
}
