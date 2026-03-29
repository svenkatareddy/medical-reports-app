import { create } from 'zustand';
import { User } from '@/types';
import * as authService from '@/services/auth.service';
import {
  saveTokens,
  getAccessToken,
  getRefreshToken,
  clearTokens,
} from '@/services/storage';
import * as SecureStore from 'expo-secure-store';

const USER_KEY = 'medical_user_data';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const tokens = await authService.login(email, password);
      const user: User = { userId: tokens.userId, email: tokens.email, name: tokens.name };
      await saveTokens(tokens.accessToken, tokens.refreshToken);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { detail?: string } } })?.response
          ?.data?.detail ||
        (error instanceof Error ? error.message : 'Login failed');
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  register: async (name: string, email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const tokens = await authService.register(name, email, password);
      const user: User = { userId: tokens.userId, email: tokens.email, name: tokens.name };
      await saveTokens(tokens.accessToken, tokens.refreshToken);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error: unknown) {
      const message =
        (error as { response?: { data?: { detail?: string } } })?.response
          ?.data?.detail ||
        (error instanceof Error ? error.message : 'Registration failed');
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
    } finally {
      await clearTokens();
      await SecureStore.deleteItemAsync(USER_KEY);
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
      });
    }
  },

  hydrate: async () => {
    set({ isLoading: true });
    try {
      const [accessToken, refreshToken, userJson] = await Promise.all([
        getAccessToken(),
        getRefreshToken(),
        SecureStore.getItemAsync(USER_KEY),
      ]);

      if (accessToken && refreshToken && userJson) {
        const user: User = JSON.parse(userJson);
        set({ user, isAuthenticated: true, isLoading: false });
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));
