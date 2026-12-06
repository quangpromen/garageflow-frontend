import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { registerUnauthorizedHandler } from '@/shared/api/httpClient';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { AuthResponseDto, LoginCommand, UserProfileDto } from '@/shared/types/api';
import {
  clearStoredSession,
  getStoredSession,
  setStoredSession,
} from '@/shared/utils/storage';
import { ROLE_HOME_ROUTE, ROLE_META, isRouteAllowedForRole } from '../config/rbac';
import * as authApi from './authApi';

interface AuthContextValue {
  user: UserProfileDto | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  isSwitchingRole: boolean;
  login: (payload: LoginCommand) => Promise<UserProfileDto>;
  loginAsDemo: (username: string) => Promise<UserProfileDto>;
  switchDemoRole: (
    username: string,
    currentPathname: string,
    navigate: (to: string, opts?: { replace?: boolean }) => void,
  ) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const initialSession = useMemo(() => getStoredSession(), []);

  const [user, setUser] = useState<UserProfileDto | null>(initialSession?.user ?? null);
  const [accessToken, setAccessToken] = useState<string | null>(
    initialSession?.accessToken ?? null,
  );
  const [isHydrating, setIsHydrating] = useState<boolean>(Boolean(initialSession?.accessToken));
  const [isSwitchingRole, setIsSwitchingRole] = useState<boolean>(false);

  const applyAuthSession = useCallback(
    (auth: AuthResponseDto) => {
      // Clear QueryCache synchronously BEFORE applying new role state so
      // privileged data (e.g. Admin WAC) never leaks or flashes under another role.
      queryClient.clear();
      setStoredSession({
        accessToken: auth.accessToken,
        expiresAt: auth.expiresAt,
        user: auth.user,
      });
      setAccessToken(auth.accessToken);
      setUser(auth.user);
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    clearStoredSession();
    queryClient.clear();
    setAccessToken(null);
    setUser(null);
  }, [queryClient]);

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      queryClient.clear();
      setAccessToken(null);
      setUser(null);
      toast.error('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.');
    });
    return () => registerUnauthorizedHandler(null);
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    const session = getStoredSession();
    if (!session?.accessToken) {
      setIsHydrating(false);
      return;
    }

    authApi
      .getMe()
      .then((profile) => {
        if (!active) return;
        setUser(profile);
        setStoredSession({
          accessToken: session.accessToken,
          expiresAt: session.expiresAt,
          user: profile,
        });
      })
      .catch(() => {
        if (!active) return;
        clearStoredSession();
        queryClient.clear();
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setIsHydrating(false);
      });

    return () => {
      active = false;
    };
  }, [queryClient]);

  const login = useCallback(
    async (payload: LoginCommand): Promise<UserProfileDto> => {
      const auth = await authApi.loginWithPassword(payload);
      applyAuthSession(auth);
      return auth.user;
    },
    [applyAuthSession],
  );

  const loginAsDemo = useCallback(
    async (username: string): Promise<UserProfileDto> => {
      const auth = await authApi.demoLogin(username);
      applyAuthSession(auth);
      return auth.user;
    },
    [applyAuthSession],
  );

  const switchDemoRole = useCallback(
    async (
      username: string,
      currentPathname: string,
      navigate: (to: string, opts?: { replace?: boolean }) => void,
    ) => {
      if (isSwitchingRole || user?.username === username) return;
      setIsSwitchingRole(true);
      try {
        const auth = await authApi.demoLogin(username);
        applyAuthSession(auth);

        const nextRole = auth.user.role;
        const canStayOnCurrentRoute = isRouteAllowedForRole(currentPathname, nextRole);
        const targetRoute = canStayOnCurrentRoute ? currentPathname : ROLE_HOME_ROUTE[nextRole];

        if (!canStayOnCurrentRoute) {
          navigate(targetRoute, { replace: true });
        }

        toast.success(
          `Đã chuyển vai trò: ${auth.user.fullName} (${ROLE_META[nextRole].shortLabelVi})`,
        );
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setIsSwitchingRole(false);
      }
    },
    [applyAuthSession, isSwitchingRole, user?.username],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      isAuthenticated: Boolean(user && accessToken),
      isHydrating,
      isSwitchingRole,
      login,
      loginAsDemo,
      switchDemoRole,
      logout,
    }),
    [
      user,
      accessToken,
      isHydrating,
      isSwitchingRole,
      login,
      loginAsDemo,
      switchDemoRole,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
}
