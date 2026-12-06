import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button } from '@/shared/ui';
import type { UserRole } from '@/shared/types/api';
import { ROLE_HOME_ROUTE, ROLE_META } from '../config/rbac';
import { useAuth } from './AuthContext';

interface ForbiddenPageProps {
  requiredRoles?: readonly UserRole[];
  attemptedPath?: string;
}

export function ForbiddenPage({ requiredRoles, attemptedPath }: ForbiddenPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const homeRoute = user ? ROLE_HOME_ROUTE[user.role] : '/login';
  const currentMeta = user ? ROLE_META[user.role] : null;

  return (
    <div className="max-w-xl mx-auto mt-10 bg-white rounded-2xl border border-[#E2E6EC] p-8 shadow-xs">
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge tone="red">403 · Không có quyền truy cập</Badge>
            {currentMeta && <Badge tone={currentMeta.badgeTone}>{currentMeta.titleVi}</Badge>}
          </div>

          <h1 className="font-display text-xl font-bold text-[#0F141B] mt-3">
            Chức năng bị giới hạn theo Ma trận RBAC
          </h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Vai trò hiện tại của bạn (<strong>{currentMeta?.titleVi ?? 'Khách'}</strong>) không được
            phép truy cập phân hệ{' '}
            {attemptedPath ? (
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                {attemptedPath}
              </code>
            ) : (
              'này'
            )}
            . Bạn có thể chuyển vai trò nhanh trên thanh tiêu đề hoặc quay về màn hình làm việc chính.
          </p>

          {requiredRoles && requiredRoles.length > 0 && (
            <div className="mt-4 rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Vai trò được phép: </span>
              {requiredRoles.map((r) => ROLE_META[r].titleVi).join(' · ')}
            </div>
          )}

          <div className="mt-6">
            <Button variant="secondary" onClick={() => navigate(homeRoute, { replace: true })}>
              <ArrowLeft className="w-4 h-4" />
              Về trang làm việc của tôi
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
