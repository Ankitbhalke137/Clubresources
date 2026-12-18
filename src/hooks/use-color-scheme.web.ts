/**
 * @fileoverview SSR-safe Web color scheme hook using `useSyncExternalStore`.
 */

import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

/**
 * Subscribes to system appearance changes on Web browsers.
 *
 * @param onStoreChange - React store invalidation callback.
 * @returns Unsubscribe cleanup function.
 */
function subscribe(onStoreChange: () => void) {
  const subscription = Appearance.addChangeListener(onStoreChange);
  return () => subscription.remove();
}

/**
 * Returns the browser's active color scheme while matching the server's `'light'`
 * snapshot during SSR hydration to prevent hydration mismatches.
 *
 * @returns `'light'`, `'dark'`, or `null`/`undefined`.
 */
export function useColorScheme() {
  return useSyncExternalStore(subscribe, Appearance.getColorScheme, () => 'light');
}
