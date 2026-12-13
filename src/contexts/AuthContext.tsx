import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuthStore } from '@/store/auth';
import { api, loadDemoMode, setToken, removeToken, getToken } from '@/lib/api';
import { User, Membership, Tenant } from '@/types';

const AuthContext = createContext<{
  user: User | null;
  memberships: Membership[];
  activeTenant: Tenant | null;
  isLoading: boolean;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  setActiveTenant: (tenant: Tenant | null) => void;
  refresh: () => Promise<void>;
} | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const { user, memberships, activeTenant, setUser, setMemberships, setActiveTenant, logout: storeLogout } = useAuthStore();

  const loadProfile = useCallback(async () => {
    const { memberships: mems } = await api.get('/memberships');
    const list = (mems ?? []) as Membership[];
    setMemberships(list);
    if (!useAuthStore.getState().activeTenant && list.length > 0) {
      setActiveTenant(list[0].tenant);
    }
  }, [setMemberships, setActiveTenant]);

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
        // ignore — stay on the auth screen
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [loadProfile, setUser]);

  const login = async (token: string, user: User) => {
    await setToken(token);
    setUser(user);
    try {
      await loadProfile();
    } catch {
      // ignore — profile data can be retried from the profile screen
    }
    setIsLoading(false);
  };

  const logout = async () => {
    await removeToken();
    storeLogout();
  };

  const refresh = async () => {
    try {
      const token = await getToken();
      if (!token) return;
      const { user: me } = await api.get('/me');
      setUser(me as User);
      await loadProfile();
    } catch {
      // ignore
    }
  };

  const value = {
    user,
    memberships,
    activeTenant,
    isLoading,
    login,
    logout,
    setActiveTenant,
    refresh,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
