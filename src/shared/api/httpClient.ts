import axios from 'axios';
import { parseApiError } from './problemDetails';
import { clearStoredSession, getStoredSession } from '@/shared/utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    Accept: 'application/json, application/problem+json',
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = parseApiError(error);
    const requestUrl = axios.isAxiosError(error) ? error.config?.url ?? '' : '';
    const isAuthAttempt =
      requestUrl.includes('/api/v1/auth/login') ||
      requestUrl.includes('/api/v1/auth/demo-login/');

    if (apiError.status === 401 && !isAuthAttempt) {
      clearStoredSession();
      unauthorizedHandler?.();
    }

    return Promise.reject(apiError);
  },
);
