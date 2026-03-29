import apiClient from './api';
import { AuthTokens } from '@/types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function register(
  name: string,
  email: string,
  password: string
): Promise<AuthTokens> {
  const response = await apiClient.post<AuthTokens>('/auth/register', {
    name,
    email,
    password,
  });
  return response.data;
}

export async function login(
  email: string,
  password: string
): Promise<AuthTokens> {
  const response = await apiClient.post<AuthTokens>('/auth/login', {
    email,
    password,
  });
  return response.data;
}

export async function refresh(refreshToken: string): Promise<AuthTokens> {
  const response = await apiClient.post<AuthTokens>('/auth/refresh', {
    refreshToken,
  });
  return response.data;
}

export async function logout(): Promise<void> {
  try {
    await apiClient.post('/auth/logout');
  } catch {
    // Ignore logout errors - we'll clear tokens locally regardless
  }
}
