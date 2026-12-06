import type { UserProfileDto } from '@/shared/types/api';

const SESSION_STORAGE_KEY = 'garageflow_auth_session';

export interface StoredAuthSession {
  accessToken: string;
  expiresAt: string;
  user: UserProfileDto;
}

export function getStoredSession(): StoredAuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuthSession;
    if (!parsed?.accessToken || !parsed?.user?.role) {
      return null;
    }
    if (parsed.expiresAt) {
      const exp = new Date(parsed.expiresAt).getTime();
      if (!Number.isNaN(exp) && exp <= Date.now()) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setStoredSession(session: StoredAuthSession): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
