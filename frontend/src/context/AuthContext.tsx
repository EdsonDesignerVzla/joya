'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, clearTokens, getToken, setTokens } from '@/lib/api';

export interface UserProfile {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  roleCode: string;
  roleName: string;
  departmentCode: string;
  departmentName: string;
  permissions: string[];
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function getHomeRouteForRole(roleCode: string): string {
  switch (roleCode) {
    case 'VENDEDOR':
      return '/vendedor';
    case 'SUPERVISOR':
      return '/supervisor';
    case 'ADMIN_MASTER':
      return '/admin';
    case 'ALMACEN':
      return '/almacen';
    case 'MERCADERISTA':
      return '/mercadeo';
    case 'DUENO':
      return '/dueno';
    default:
      return '/login';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiFetch<UserProfile>('/auth/me')
      .then((profile) => setUser(profile))
      .catch(() => {
        clearTokens();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (username: string, password: string) => {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth < 768 ||
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));
    const res = await apiFetch<{
      accessToken: string;
      refreshToken: string;
      sessionId: string;
      user: UserProfile;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password, isMobile }),
    });
    setTokens(res.accessToken, res.refreshToken, res.sessionId);
    setUser(res.user);
    router.push(getHomeRouteForRole(res.user.roleCode));
  };

  const logout = async () => {
    const sessionId = typeof window !== 'undefined' ? localStorage.getItem('joya_session_id') : null;
    try {
      await apiFetch('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      });
    } catch {
      // ignore
    }
    clearTokens();
    setUser(null);
    router.push('/login');
  };

  const hasPermission = (perm: string) => {
    if (!user) return false;
    if (user.roleCode === 'ADMIN_MASTER') return true;
    return user.permissions.includes(perm);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
