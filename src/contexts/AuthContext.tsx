/**
 * @fileoverview React Context provider bridging secure token storage, Zustand auth state,
 * and automatic 401 session-expiry sign-out.
 */

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuthStore } from '@/store/auth';
import {
  api,
  getToken,
  loadDemoMode,
  removeToken,
  setToken,
  setUnauthorizedHandler,
} from '@/lib/api';
import type { Membership, Tenant, User } from '@/types';

/**
 * Public API exposed by {@link AuthProvider} and consumed via {@link useAuth}.
 */
export interface AuthContextValue {
  /** Signed-in user profile, or `null` when logged out. */
  user: User | null;
  /** Campus/club memberships belonging to the current user. */
  memberships: Membership[];
  /** Currently active campus/club tenant. */
  activeTenant: Tenant | null;
  /** `true` until initial token and membership hydration completes. */
  isLoading: boolean;
  /** Persists a new auth token, sets user state, and fetches memberships. */
  login: (token: string, user: User) => Promise<void>;
  /** Clears persisted credentials and resets all session state. */
  logout: () => Promise<void>;
  /** Switches the active campus/club tenant across the app. */
  setActiveTenant: (tenant: Tenant | null) => void;
  /** Re-fetches `/me` and `/memberships` when a token is present. */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Hydrates persisted credentials on mount, registers global 401 handling, and
 * exposes authentication actions to the component tree.
 *
 * @param props - Child React elements wrapped by the provider.
 * @returns An `AuthContext.Provider` element.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const {
    user,
    memberships,
    activeTenant,
    setUser,
    setMemberships,
    setActiveTenant,
    logout: storeLogout,
  } = useAuthStore();

  /**
   * Loads tenant memberships and defaults `activeTenant` to the user's first membership
   * if none is currently selected.
   */
  const loadProfile = useCallback(async () => {
    const { memberships: mems } = await api.get('/memberships');
    const list = (mems ?? []) as Membership[];
    setMemberships(list);
    if (!useAuthStore.getState().activeTenant && list.length > 0) {
      setActiveTenant(list[0].tenant);
    }
  }, [setMemberships, setActiveTenant]);

  /**
   * Deletes the stored token and resets Zustand auth state.
   */
  const logout = useCallback(async () => {
    await removeToken();
    storeLogout();
  }, [storeLogout]);

  // When the API returns 401 anywhere, clear the expired session so the
  // auth gate redirects to the login screen instead of leaving a broken state.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Hydrate demo-mode preference and any persisted session token at startup.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await loadDemoMode();
        const token = await getToken();
        if (token) {
          const { user: me } = await api.get('/me');
          if (mounted) setUser(me as User);
          await loadProfile();
        }
      } catch {
        // Ignore startup auth failures so the auth gate cleanly routes to login.
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadProfile, setUser]);

  /**
   * Completes sign-in by storing the JWT, setting the user, and loading memberships.
   */
  const login = async (token: string, nextUser: User) => {
    await setToken(token);
    setUser(nextUser);
    try {
      await loadProfile();
    } catch {
      // Ignore — profile data can be retried from the profile screen.
    }
    setIsLoading(false);
  };

  /**
   * Refreshes `/me` and tenant memberships if a token is stored.
   */
  const refresh = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const { user: me } = await api.get('/me');
      setUser(me as User);
      await loadProfile();
    } catch {
      // Ignore transient refresh errors.
    }
  };

  const value: AuthContextValue = {
    user,
    memberships,
    activeTenant,
    isLoading,
    login,
    logout,
    setActiveTenant,
    refresh,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Accesses the active {@link AuthContextValue}.
 *
 * @throws {Error} When invoked outside of an {@link AuthProvider}.
 * @returns The current auth context value.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
