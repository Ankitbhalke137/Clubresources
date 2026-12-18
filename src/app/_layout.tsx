/**
 * @fileoverview Root Expo Router layout wiring theme, React Query, auth gating, and push setup.
 */

import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { UpdatePrompt } from '@/components/update-prompt';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import { useAppColors } from '@/hooks/use-app-colors';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Hold the native splash screen until persisted auth state finishes hydrating.
SplashScreen.preventAutoHideAsync();

/**
 * Shared React Query client configured with a 60-second stale window and a single retry.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60,
      retry: 1,
    },
  },
});

/**
 * Coordinates authentication redirects, splash dismissal, push registration, and
 * top-level stack navigation once auth hydration completes.
 *
 * @returns The guarded root stack navigator, or `null` while auth is hydrating.
 */
function AuthGate() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const c = useAppColors();

  usePushNotifications(!!user);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    // Redirect unauthenticated users to login, and signed-in users away from auth screens.
    if (!user && !inAuthGroup) {
      router.replace('/login');
    } else if (user && inAuthGroup) {
      router.replace('/');
    }
  }, [user, isLoading, segments, router]);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isLoading]);

  if (isLoading) {
    return null;
  }

  return (
    <>
      <UpdatePrompt />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.bg },
        }}
      >
        <Stack.Screen name="(app)" />
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="book/[id]" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </>
  );
}

/**
 * Top-level Expo Router entry layout wrapping navigation theme, query cache, and auth context.
 *
 * @returns The application root provider tree.
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();
  const c = useAppColors();
  const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

  const navigationTheme = {
    ...base,
    dark: colorScheme === 'dark',
    colors: {
      ...base.colors,
      primary: c.brand,
      background: c.bg,
      card: c.surface,
      text: c.text,
      border: c.border,
      notification: c.danger,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthGate />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
