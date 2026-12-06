import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  BellRing,
  Boxes,
  Car,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Columns3,
  FileText,
  LogOut,
  Menu,
  Package,
  PackagePlus,
  Receipt,
  Search,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Badge } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import {
  NAV_GROUPS,
  ROLE_META,
  getNavItemForPath,
  type NavIconName,
} from '../config/rbac';
import { useWorkshopSignalR } from '../realtime/WorkshopSignalRContext';
import { DemoRoleSwitcher } from './DemoRoleSwitcher';

function renderNavIcon(iconName: NavIconName): ReactNode {
  const cls = 'w-4 h-4 shrink-0';
  switch (iconName) {
    case 'search':
      return <Search className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'car':
      return <Car className={cls} />;
    case 'file-text':
      return <FileText className={cls} />;
    case 'package':
      return <Package className={cls} />;
    case 'package-plus':
      return <PackagePlus className={cls} />;
    case 'boxes':
      return <Boxes className={cls} />;
    case 'truck':
      return <Truck className={cls} />;
    case 'kanban':
      return <Columns3 className={cls} />;
    case 'wrench':
      return <Wrench className={cls} />;
    case 'clipboard':
      return <ClipboardCheck className={cls} />;
    case 'bar-chart':
      return <BarChart3 className={cls} />;
    case 'receipt':
      return <Receipt className={cls} />;
    case 'arrow-down-left':
      return <ArrowDownLeft className={cls} />;
    case 'arrow-up-right':
      return <ArrowUpRight className={cls} />;
    case 'bell':
      return <BellRing className={cls} />;
    case 'shield':
      return <ShieldCheck className={cls} />;
  }
}

export function ErpLayout() {
  const { user, logout } = useAuth();
  const signalR = useWorkshopSignalR();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const signalrMeta =
    signalR.status === 'connected'
      ? {
          label: 'SignalR Live',
          dotClass: 'bg-emerald-500 animate-pulse',
          pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        }
      : signalR.status === 'connecting' || signalR.status === 'reconnecting'
        ? {
            label: 'Đang kết nối...',
            dotClass: 'bg-amber-500 animate-pulse',
            pillClass: 'border-amber-200 bg-amber-50 text-amber-800',
          }
        : {
            label: 'SignalR Offline',
            dotClass: 'bg-slate-400',
            pillClass: 'border-slate-200 bg-slate-100 text-slate-600',
          };

  const roleMeta = ROLE_META[user.role];
  const currentNav = getNavItemForPath(location.pathname);

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.allowedRoles.includes(user.role)),
  })).filter((group) => group.items.length > 0);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const sidebarBody = (isMobile: boolean) => (
    <div className="flex flex-col h-full bg-[#0F141B] text-slate-200 select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className={cn('flex items-center gap-2.5 overflow-hidden', !isMobile && collapsed && 'justify-center w-full')}>
          <div className="h-9 w-9 rounded-xl bg-[#EA580C] flex items-center justify-center shrink-0 shadow-sm">
            <Wrench className="w-4 h-4 text-white" />
          </div>
          {(isMobile || !collapsed) && (
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-white tracking-tight truncate">
                GARAGEFLOW
              </div>
              <div className="text-[10px] text-slate-400 uppercase tracking-widest">
                Workshop ERP
              </div>
            </div>
          )}
        </div>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Đóng menu"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              title="Thu gọn thanh bên"
              aria-label="Thu gọn thanh bên"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed on desktop */}
      {!isMobile && collapsed && (
        <div className="px-2 pt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            title="Mở rộng thanh bên"
            aria-label="Mở rộng thanh bên"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Menu điều hướng chính">
        {visibleGroups.map((group) => (
          <div key={group.id}>
            {(isMobile || !collapsed) && (
              <div className="px-2.5 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.label}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.id}
                  to={item.path}
                  onClick={() => isMobile && setMobileOpen(false)}
                  title={!isMobile && collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      !isMobile && collapsed && 'justify-center px-2',
                      isActive
                        ? 'bg-[#EA580C]/15 text-white border border-[#EA580C]/35'
                        : 'text-slate-300 hover:bg-white/6 hover:text-white border border-transparent',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#EA580C]" />
                      )}
                      <span className={cn(isActive ? 'text-[#FB923C]' : 'text-slate-400 group-hover:text-slate-200')}>
                        {renderNavIcon(item.iconName)}
                      </span>
                      {(isMobile || !collapsed) && <span className="truncate">{item.label}</span>}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Current User Footer */}
      <div className="p-3 border-t border-white/10 bg-[#0B0F15] shrink-0">
        {isMobile || !collapsed ? (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#18202B] border border-white/8 p-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={cn('h-2 w-2 rounded-full shrink-0', roleMeta.dotClass)} />
                <span className="text-xs font-semibold text-white truncate">{user.fullName}</span>
              </div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                {roleMeta.titleVi}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleLogout}
            title={`Đăng xuất (${user.fullName})`}
            aria-label="Đăng xuất"
            className="w-full h-10 rounded-xl inline-flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 border-r border-[#1E293B] transition-[width] duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        {sidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarBody(true)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 min-h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E6EC] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden h-9 w-9 rounded-lg border border-[#E2E6EC] inline-flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base sm:text-lg font-bold text-[#0F141B] truncate">
                  {currentNav?.pageTitle ?? 'GarageFlow ERP'}
                </h1>
                <Badge tone={roleMeta.badgeTone} className="hidden sm:inline-flex">
                  {roleMeta.shortLabelVi}
                </Badge>
              </div>
              {currentNav?.pageSubtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block">
                  {currentNav.pageSubtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto max-w-full">
            <span
              data-testid="signalr-status-pill"
              title={`Hub: ${signalR.hubUrl}${
                signalR.lastEventName
                  ? ` · Sự kiện gần nhất: ${signalR.lastEventName} (${formatDateTime(signalR.lastEventAt)})`
                  : ''
              }`}
              className={cn(
                'hidden md:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0',
                signalrMeta.pillClass,
              )}
            >
              <span className={cn('h-2 w-2 rounded-full', signalrMeta.dotClass)} />
              {signalrMeta.label}
            </span>
            <DemoRoleSwitcher />
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
