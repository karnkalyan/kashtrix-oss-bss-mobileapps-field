import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { apiRequest, setAccessToken } from '../api/client';
import * as SecureStore from 'expo-secure-store';
import { registerForPushNotificationsAsync, savePushTokenToBackend, removePushTokenFromBackend } from '../utils/pushNotifications';

const TOKEN_KEY = 'staff_auth_token_v1';
const USER_KEY = 'staff_auth_user_v1';
const PUSH_TOKEN_KEY = 'staff_push_token_v1';

type AuthUser = {
  id: number;
  name?: string;
  email: string;
  role?: { name?: string } | string | null;
  customerId?: number | null;
  branchId?: number | null;
};

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getRoleName(user: AuthUser) {
  return typeof user.role === 'string' ? user.role : user.role?.name;
}

function isStaffUser(user: AuthUser) {
  const roleName = String(getRoleName(user) || '').toLowerCase();
  return roleName === 'field staff' || roleName === 'global field staff' || roleName === 'branch field staff' || roleName === 'admin';
}

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    async function restoreSession() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const storedUser = await SecureStore.getItemAsync(USER_KEY);

        if (storedToken && storedUser) {
          const parsedUser = JSON.parse(storedUser);
          setAccessToken(storedToken);
          setToken(storedToken);
          setUser(parsedUser);

          // Register and update push notification token on startup
          registerForPushNotificationsAsync().then(async (pushToken) => {
            if (pushToken) {
              await SecureStore.setItemAsync(PUSH_TOKEN_KEY, pushToken);
              await savePushTokenToBackend(pushToken);
            }
          });
        }
      } catch (error) {
        console.error('Failed to restore session:', error);
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    token,
    loading,
    login: async (email: string, password: string) => {
      const result = await apiRequest<{ accessToken: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password, rememberMe: true }),
      });
      if (!isStaffUser(result.user)) {
        setAccessToken(null);
        throw new Error('Only field staff accounts can sign in to the app.');
      }

      setAccessToken(result.accessToken);
      setToken(result.accessToken);
      setUser(result.user);

      // Save credentials to SecureStore
      await SecureStore.setItemAsync(TOKEN_KEY, result.accessToken);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(result.user));

      // Register push token
      registerForPushNotificationsAsync().then(async (pushToken) => {
        if (pushToken) {
          await SecureStore.setItemAsync(PUSH_TOKEN_KEY, pushToken);
          await savePushTokenToBackend(pushToken);
        }
      });
    },
    logout: async () => {
      try {
        const pushToken = await SecureStore.getItemAsync(PUSH_TOKEN_KEY);
        if (pushToken) {
          await removePushTokenFromBackend(pushToken);
          await SecureStore.deleteItemAsync(PUSH_TOKEN_KEY);
        }
        await apiRequest('/auth/logout', { method: 'POST' });
      } catch {
        // Local logout should still clear mobile state if the server is unreachable.
      }

      setAccessToken(null);
      setToken(null);
      setUser(null);

      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
    },
  }), [token, user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
