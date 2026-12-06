import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '@/shared/types/api';
import { useAuth } from './AuthContext';
import { ForbiddenPage } from './ForbiddenPage';

interface RoleGuardProps {
  allowedRoles?: readonly UserRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, isAuthenticated, isHydrating } = useAuth();
  const location = useLocation();

  if (isHydrating) {
    return (
      <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 rounded-xl bg-white border border-[#E2E6EC] px-4 py-3 shadow-xs">
          <span className="h-4 w-4 rounded-full border-2 border-[#EA580C] border-t-transparent animate-spin" />
          <span className="text-sm font-medium text-slate-700">Đang xác thực phiên làm việc...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <ForbiddenPage requiredRoles={allowedRoles} attemptedPath={location.pathname} />;
  }

  return <>{children}</>;
}
