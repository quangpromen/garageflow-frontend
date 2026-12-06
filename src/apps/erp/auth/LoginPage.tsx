import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '@/shared/api/problemDetails';
import { Badge, Button } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { ROLE_HOME_ROUTE, ROLE_META } from '../config/rbac';
import { getDemoPersonas } from './authApi';
import { useAuth } from './AuthContext';

export function LoginPage() {
  const { isAuthenticated, user, login, loginAsDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingDemoUser, setLoadingDemoUser] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const personasQuery = useQuery({
    queryKey: ['auth', 'demo-personas'],
    queryFn: getDemoPersonas,
    staleTime: 1000 * 60 * 10,
  });

  if (isAuthenticated && user) {
    return <Navigate to={ROLE_HOME_ROUTE[user.role]} replace />;
  }

  const fromPath = (location.state as { from?: string } | null)?.from;

  async function handleDemoLogin(personaUsername: string) {
    setFormError(null);
    setFieldErrors({});
    setLoadingDemoUser(personaUsername);
    try {
      const loggedInUser = await loginAsDemo(personaUsername);
      toast.success(
        `Đăng nhập thành công: ${loggedInUser.fullName} (${ROLE_META[loggedInUser.role].shortLabelVi})`,
      );
      navigate(ROLE_HOME_ROUTE[loggedInUser.role], { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setLoadingDemoUser(null);
    }
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const loggedInUser = await login({ username: username.trim(), password });
      toast.success(`Chào mừng ${loggedInUser.fullName} quay trở lại!`);
      navigate(fromPath || ROLE_HOME_ROUTE[loggedInUser.role], { replace: true });
    } catch (err) {
      setFormError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F5F7] grid lg:grid-cols-12">
      {/* Left Carbon Cockpit Panel */}
      <aside className="lg:col-span-5 bg-[#0F141B] text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        {/* Subtle technical grid pattern */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-[#EA580C]/20 blur-3xl" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#EA580C] flex items-center justify-center shadow-lg shadow-orange-950/50">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-display font-bold text-lg tracking-tight leading-none">
                GARAGEFLOW ERP
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Vertical Operating System · Auto Service
              </div>
            </div>
          </div>

          <div className="mt-10 lg:mt-14">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/8 border border-white/12 px-3 py-1 text-xs font-medium text-orange-300">
              <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" />
              Phase 1 · Master Data & RBAC Foundation
            </div>
            <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight mt-4 leading-[1.15]">
              Kiểm soát xưởng dịch vụ ô tô theo thời gian thực.
            </h1>
            <p className="text-sm text-slate-300 mt-4 leading-relaxed max-w-md">
              Tra cứu lịch sử ODO & bảo hành trong 1 giây, phân tách 3 chỉ số kho{' '}
              <span className="font-mono-tech text-slate-100">OnHand / Reserved / Available</span>,
              và bảo vệ dữ liệu nhạy cảm bằng Physical DTO Masking theo từng vai trò.
            </p>
          </div>

          {/* Live System Telemetry Strip */}
          <div className="mt-8 grid grid-cols-2 gap-3 max-w-md">
            <div className="rounded-xl bg-[#18202B] border border-white/10 p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Master Data Seed
              </div>
              <div className="font-mono-tech text-lg font-bold text-white mt-1">
                18 Xe · 50 Mã PT
              </div>
            </div>
            <div className="rounded-xl bg-[#18202B] border border-white/10 p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Kiến trúc Bảo mật
              </div>
              <div className="font-mono-tech text-lg font-bold text-emerald-400 mt-1">
                DTO Masking
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>4 Role Policies · RFC 7807 API</span>
          </div>
          <Link
            to="/quote/demo-preview-token"
            className="inline-flex items-center gap-1.5 font-medium text-orange-300 hover:text-orange-200 transition-colors"
          >
            Thử chunk Khách hàng (/quote/:token)
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      {/* Right Login & 1-Click Demo Personas Panel */}
      <main className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-2xl space-y-7">
          {/* Section 1: 1-Click Demo Login Cards */}
          <section>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F141B]">
                  1-Click Demo Login
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chọn nhanh một vai trò để kiểm thử ma trận phân quyền RBAC & tách DTO thực tế
                </p>
              </div>
              <Badge tone="orange">4 Tài khoản Demo</Badge>
            </div>

            {personasQuery.isLoading ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-32 rounded-xl bg-white border border-[#E2E6EC] p-4 animate-pulse"
                  />
                ))}
              </div>
            ) : personasQuery.isError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 flex items-center justify-between gap-3">
                <span>{getErrorMessage(personasQuery.error)}</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => personasQuery.refetch()}
                >
                  Thử lại
                </Button>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3">
                {(personasQuery.data ?? []).map((persona) => {
                  const meta = ROLE_META[persona.role];
                  const isThisLoading = loadingDemoUser === persona.username;
                  return (
                    <button
                      key={persona.username}
                      type="button"
                      disabled={Boolean(loadingDemoUser) || isSubmitting}
                      onClick={() => handleDemoLogin(persona.username)}
                      className={cn(
                        'group text-left rounded-xl bg-white border border-[#E2E6EC] p-4 transition-all cursor-pointer',
                        'hover:border-[#EA580C] hover:shadow-md hover:-translate-y-0.5',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]',
                        'disabled:opacity-60 disabled:cursor-wait',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={cn('h-2.5 w-2.5 rounded-full', meta.dotClass)} />
                          <Badge tone={meta.badgeTone}>{meta.titleVi}</Badge>
                        </div>
                        <span className="font-mono-tech text-[11px] text-slate-400 group-hover:text-[#EA580C] transition-colors">
                          @{persona.username}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-sm text-[#0F141B]">
                            {persona.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {persona.specialty || meta.shortLabelVi}
                            {persona.defaultCommissionPercent > 0
                              ? ` · Hoa hồng ${persona.defaultCommissionPercent}%`
                              : ''}
                          </div>
                        </div>
                        <div className="h-8 w-8 rounded-lg bg-slate-100 group-hover:bg-[#EA580C] group-hover:text-white text-slate-600 flex items-center justify-center transition-colors shrink-0">
                          {isThisLoading ? (
                            <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                          ) : (
                            <ArrowRight className="w-4 h-4" />
                          )}
                        </div>
                      </div>

                      {persona.description && (
                        <p className="mt-2 text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {persona.description}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Divider */}
          <div className="relative flex items-center">
            <div className="flex-1 border-t border-[#E2E6EC]" />
            <span className="px-3 text-[11px] uppercase tracking-wider font-semibold text-slate-400">
              Hoặc đăng nhập bằng tài khoản
            </span>
            <div className="flex-1 border-t border-[#E2E6EC]" />
          </div>

          {/* Section 2: Standard Username / Password Form */}
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6 shadow-xs">
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
                >
                  {formError}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Tên đăng nhập
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="vd: admin, advisor, warehouse"
                      className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/15"
                    />
                  </div>
                  {fieldErrors.username?.[0] && (
                    <p className="text-[11px] text-red-600 mt-1">{fieldErrors.username[0]}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full h-10 pl-9 pr-10 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.password?.[0] && (
                    <p className="text-[11px] text-red-600 mt-1">{fieldErrors.password[0]}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Kết nối trực tiếp API {import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}</span>
                </div>
                <Button
                  type="submit"
                  variant="secondary"
                  loading={isSubmitting}
                  disabled={Boolean(loadingDemoUser)}
                >
                  <KeyRound className="w-4 h-4" />
                  Đăng nhập
                </Button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
