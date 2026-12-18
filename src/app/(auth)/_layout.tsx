/**
 * @fileoverview Stack navigator layout for unauthenticated authentication routes.
 */

import { Stack } from 'expo-router';

/**
 * Headerless stack container for `(auth)` screens (`login` and `signup`).
 *
 * @returns A configured Expo Router `<Stack />`.
 */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}
