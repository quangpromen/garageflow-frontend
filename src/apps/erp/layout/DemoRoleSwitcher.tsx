import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { cn } from '@/shared/utils/cn';
import { getDemoPersonas } from '../auth/authApi';
import { useAuth } from '../auth/AuthContext';
import { ROLE_META } from '../config/rbac';

export function DemoRoleSwitcher() {
  const { user, isSwitchingRole, switchDemoRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const personasQuery = useQuery({
    queryKey: ['auth', 'demo-personas'],
    queryFn: getDemoPersonas,
    staleTime: Infinity,
  });

  if (!user) return null;

  const personas = personasQuery.data ?? [];

  return (
    <div className="flex items-center gap-2">
      <div className="hidden xl:flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        <RefreshCw className={cn('w-3 h-3', isSwitchingRole && 'animate-spin text-[#EA580C]')} />
        <span>Demo Role:</span>
      </div>

      <div
        className="inline-flex items-center rounded-xl bg-slate-100 border border-[#E2E6EC] p-1 gap-1"
        role="group"
        aria-label="Chuyển nhanh vai trò Demo"
      >
        {personas.map((persona) => {
          const meta = ROLE_META[persona.role];
          const isActive = user.role === persona.role && user.username === persona.username;

          return (
            <button
              key={persona.username}
              type="button"
              disabled={isSwitchingRole || isActive}
              title={`${persona.fullName} — ${meta.titleVi}`}
              onClick={() => switchDemoRole(persona.username, location.pathname, navigate)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer whitespace-nowrap',
                isActive
                  ? meta.pillActiveClass
                  : 'border-transparent text-slate-600 hover:bg-white hover:text-slate-900',
                isSwitchingRole && !isActive && 'opacity-50 cursor-wait',
              )}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full shrink-0',
                  isActive ? 'bg-white' : meta.dotClass,
                )}
              />
              <span>{meta.shortLabelVi}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
