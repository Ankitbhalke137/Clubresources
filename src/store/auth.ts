/**
 * @fileoverview Zustand store holding authenticated user, memberships, and active tenant state.
 */

import { create } from 'zustand';
import type { Membership, Tenant, User } from '@/types';

/**
 * Client-side authentication and tenant-selection state managed by {@link useAuthStore}.
 */
interface AuthState {
  /** Currently signed-in user, or `null` when unauthenticated. */
  user: User | null;
  /** All campus/club memberships associated with the current user. */
  memberships: Membership[];
  /** Currently selected campus/club used to scope queries across tabs. */
  activeTenant: Tenant | null;
  /** True while initial persisted session hydration is in progress. */
  isLoading: boolean;
  /** Updates the current user record. */
  setUser: (user: User | null) => void;
  /** Replaces the list of tenant memberships. */
  setMemberships: (memberships: Membership[]) => void;
  /** Switches the active campus/club tenant. */
  setActiveTenant: (tenant: Tenant | null) => void;
  /** Toggles session hydration loading state. */
  setLoading: (loading: boolean) => void;
  /** Resets all session and tenant state back to signed-out defaults. */
  logout: () => void;
}

/**
 * Global Zustand store powering {@link AuthProvider} and imperative `getState()` reads.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  memberships: [],
  activeTenant: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setMemberships: (memberships) => set({ memberships }),
  setActiveTenant: (tenant) => set({ activeTenant: tenant }),
  setLoading: (isLoading) => set({ isLoading }),
  logout: () =>
    set({ user: null, memberships: [], activeTenant: null, isLoading: false }),
}));
