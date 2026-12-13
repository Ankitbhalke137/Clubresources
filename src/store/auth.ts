import { create } from 'zustand';
import { User, Tenant, Membership } from '@/types';

interface AuthState {
  user: User | null;
  memberships: Membership[];
  activeTenant: Tenant | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setMemberships: (memberships: Membership[]) => void;
  setActiveTenant: (tenant: Tenant | null) => void;
  setLoading: (loading: boolean) => void;
  logout: () => void;
}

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
