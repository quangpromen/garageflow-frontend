import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  EyeOff,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import {
  isAdminKanbanCard,
  isAdvisorOrAdminKanbanCard,
  isWarehouseKanbanCard,
  type KanbanCardDto,
} from '@/shared/types/api';
import { Badge, Button, EmptyState, LicensePlateBadge } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { useWorkshopSignalR } from '../realtime/WorkshopSignalRContext';
import { RO_STATUS_META } from '../repair-orders/roBadges';
import { getWorkshopKanban } from './workshopApi';

const COLUMN_ACCENT_META: Record<
  string,
  { headerBg: string; barClass: string; badgeTone: 'orange' | 'amber' | 'sky' | 'emerald' | 'neutral' }
> = {
  WaitingApproval: {
    headerBg: 'bg-orange-50/70',
    barClass: 'bg-[#EA580C]',
    badgeTone: 'orange',
  },
  WaitingParts: {
    headerBg: 'bg-amber-50/70',
    barClass: 'bg-amber-500',
    badgeTone: 'amber',
  },
  OnBay: {
    headerBg: 'bg-sky-50/70',
    barClass: 'bg-sky-600',
    badgeTone: 'sky',
  },
  QualityCheck: {
    headerBg: 'bg-indigo-50/70',
    barClass: 'bg-indigo-600',
    badgeTone: 'neutral',
  },
  ReadyForPickup: {
    headerBg: 'bg-emerald-50/70',
    barClass: 'bg-emerald-600',
    badgeTone: 'emerald',
  },
};

function KanbanCard({ card }: { card: KanbanCardDto }) {
  const statusMeta = RO_STATUS_META[card.status];
  const progressPercent =
    isAdvisorOrAdminKanbanCard(card) && card.totalApprovedTasks > 0
      ? Math.round((card.completedTasks / card.totalApprovedTasks) * 100)
      : 0;

  return (
    <article className="rounded-xl bg-white border border-[#E2E6EC] p-3.5 shadow-2xs hover:border-[#EA580C]/60 transition-colors space-y-2.5">
      {/* Top Row: Plate + Status */}
      <div className="flex items-start justify-between gap-2">
        <LicensePlateBadge plate={card.displayPlate} />
        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
      </div>

      {/* RO Number & Vehicle */}
      <div>
        <Link
          to={`/app/repair-orders/${card.repairOrderId}`}
          className="font-mono-tech text-xs font-bold text-[#0F141B] hover:text-[#EA580C] transition-colors inline-flex items-center gap-1"
        >
          {card.roNumber}
          <ExternalLink className="w-3 h-3 opacity-70" />
        </Link>
        <div className="text-xs font-semibold text-slate-800 truncate mt-0.5">
          {card.vehicleBrandModel}
        </div>
      </div>

      {/* Service Bay Pill */}
      {card.serviceBayName && (
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 border border-sky-200 px-2 py-1 text-[11px] font-medium text-sky-900 max-w-full">
          <Wrench className="w-3 h-3 shrink-0 text-sky-600" />
          <span className="truncate">{card.serviceBayName}</span>
        </div>
      )}

      {/* Alert & Fulfillment Pills */}
      {(card.hasPendingSupplementalQuote ||
        card.shortagePartsCount > 0 ||
        card.pendingPartsCount > 0 ||
        (isWarehouseKanbanCard(card) && card.pendingBuyInCount > 0)) && (
        <div className="flex flex-wrap gap-1.5">
          {card.hasPendingSupplementalQuote && (
            <Badge tone="orange">
              <Sparkles className="w-3 h-3" />
              Phát sinh chờ duyệt
            </Badge>
          )}
          {card.shortagePartsCount > 0 && (
            <Badge tone="red">
              <AlertTriangle className="w-3 h-3" />
              Thiếu {card.shortagePartsCount} PT
            </Badge>
          )}
          {card.pendingPartsCount > 0 && (
            <Badge tone="amber">
              <Package className="w-3 h-3" />
              Chờ xuất {card.pendingPartsCount} PT
            </Badge>
          )}
          {isWarehouseKanbanCard(card) && card.pendingBuyInCount > 0 && (
            <Badge tone="sky">Chờ Buy-In ({card.pendingBuyInCount})</Badge>
          )}
        </div>
      )}

      {/* ROLE-SHAPED BRANCH 1: Admin & ServiceAdvisor */}
      {isAdvisorOrAdminKanbanCard(card) && (
        <div className="pt-2 border-t border-[#E2E6EC] space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2 text-slate-600">
            <span className="inline-flex items-center gap-1 truncate font-medium text-slate-800">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{card.customerName}</span>
            </span>
            <span className="font-mono-tech text-[11px] text-slate-500 shrink-0">
              {card.customerPhone}
            </span>
          </div>

          {card.totalApprovedTasks > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Tiến độ thợ</span>
                <span className="font-mono-tech font-semibold text-slate-700">
                  {card.completedTasks}/{card.totalApprovedTasks} đầu việc
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    card.completedTasks === card.totalApprovedTasks
                      ? 'bg-emerald-500'
                      : 'bg-[#EA580C]',
                  )}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] text-slate-500">Tổng báo giá</span>
            <span className="font-mono-tech font-bold text-[#0F141B]">
              {card.grandTotalAmount > 0 ? formatVnd(card.grandTotalAmount) : 'Chưa báo giá'}
            </span>
          </div>

          {isAdminKanbanCard(card) && card.grandTotalAmount > 0 && (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px]">
              <span className="font-medium text-emerald-900">Lãi dự kiến</span>
              <span className="font-mono-tech font-bold text-emerald-700">
                {formatVnd(card.netProfitPreview)}
              </span>
            </div>
          )}

          {card.demoRawToken && (
            <div className="pt-1 flex items-center gap-1.5">
              <Link
                to={`/quote/${card.demoRawToken}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white px-2.5 py-1.5 text-[11px] font-semibold transition-colors"
              >
                <ExternalLink className="w-3 h-3" />
                Mở DVI Portal
              </Link>
              <button
                type="button"
                title="Copy link DVI Portal"
                aria-label="Copy link DVI Portal"
                onClick={() => {
                  const fullUrl = `${window.location.origin}/quote/${card.demoRawToken}`;
                  void navigator.clipboard.writeText(fullUrl);
                  toast.success(`Đã copy Magic Link cho ${card.roNumber}`);
                }}
                className="h-7 w-7 rounded-lg border border-[#E2E6EC] hover:bg-slate-50 text-slate-600 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <Copy className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ROLE-SHAPED BRANCH 2: WarehouseKeeper (Zero Customer/Price Info — AI-RULE-06) */}
      {isWarehouseKanbanCard(card) && (
        <div className="pt-2 border-t border-[#E2E6EC] flex items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="truncate">Nhận: {formatDateTime(card.receivedAt)}</span>
          <Link
            to={`/app/repair-orders/${card.repairOrderId}`}
            className="font-semibold text-[#EA580C] hover:text-[#C2410C] shrink-0"
          >
            Điều phối kho →
          </Link>
        </div>
      )}
    </article>
  );
}

export function WorkshopKanbanPage() {
  const { user } = useAuth();
  const signalR = useWorkshopSignalR();

  const [searchTerm, setSearchTerm] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);

  const kanbanQuery = useQuery({
    queryKey: ['erp', user?.role, 'workshop-kanban'],
    queryFn: getWorkshopKanban,
  });

  const sortedBays = useMemo(
    () => [...(kanbanQuery.data?.serviceBays ?? [])].sort((a, b) => a.sortOrder - b.sortOrder),
    [kanbanQuery.data?.serviceBays],
  );

  const filteredColumns = useMemo(() => {
    const rawColumns = kanbanQuery.data?.columns ?? [];
    const q = searchTerm.trim().toLowerCase();

    return rawColumns.map((col) => {
      const cards = (col.cards ?? []).filter((card) => {
        if (onlyAlerts) {
          const hasAlert =
            card.hasPendingSupplementalQuote ||
            card.shortagePartsCount > 0 ||
            card.pendingPartsCount > 0;
          if (!hasAlert) return false;
        }
        if (!q) return true;

        const baseMatch =
          card.displayPlate.toLowerCase().includes(q) ||
          card.roNumber.toLowerCase().includes(q) ||
          card.vehicleBrandModel.toLowerCase().includes(q);
        if (baseMatch) return true;

        if (isAdvisorOrAdminKanbanCard(card)) {
          return (
            card.customerName.toLowerCase().includes(q) ||
            card.customerPhone.toLowerCase().includes(q)
          );
        }
        return false;
      });

      return {
        ...col,
        cards,
      };
    });
  }, [kanbanQuery.data?.columns, searchTerm, onlyAlerts]);

  const totalVisibleCards = useMemo(
    () => filteredColumns.reduce((sum, col) => sum + col.cards.length, 0),
    [filteredColumns],
  );

  return (
    <div className="space-y-5">
      {/* Warehouse Zero-Price Notice */}
      {user?.role === 'WarehouseKeeper' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              <strong>Chế độ Thủ kho trên Kanban (AI-RULE-06):</strong> API chỉ trả số lượng phụ
              tùng cần xuất / thiếu tồn / chờ mua ngoài; thông tin SĐT khách và doanh thu được ẩn
              vật lý 100%.
            </span>
          </div>
          <Link to="/app/inventory/fulfillment">
            <Button size="sm" variant="secondary">
              Mở Xuất kho RO →
            </Button>
          </Link>
        </div>
      )}

      {/* Controls & Real-time Filter Bar */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm biển số, mã RO, dòng xe..."
              className="w-full h-9 rounded-xl border border-[#E2E6EC] bg-slate-50/70 pl-9 pr-3 text-xs text-[#0F141B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20 focus:border-[#EA580C] focus:bg-white"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyAlerts((prev) => !prev)}
            className={cn(
              'h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer',
              onlyAlerts
                ? 'bg-[#EA580C] text-white border-[#EA580C]'
                : 'bg-white text-slate-700 border-[#E2E6EC] hover:bg-slate-50',
            )}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Chỉ xe cần chú ý (PT / Phát sinh)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="text-slate-500">
            Hiển thị <strong className="font-mono-tech text-slate-900">{totalVisibleCards}</strong> RO
          </span>
          <Badge tone={signalR.status === 'connected' ? 'emerald' : 'amber'}>
            {signalR.status === 'connected' ? 'Đồng bộ SignalR Live' : 'Đang đồng bộ...'}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void kanbanQuery.refetch()}
            disabled={kanbanQuery.isFetching}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', kanbanQuery.isFetching && 'animate-spin')} />
            Làm mới
          </Button>
        </div>
      </section>

      {/* Live Service Bays Floor Strip */}
      {sortedBays.length > 0 && (
        <section className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xs font-bold uppercase tracking-wider text-slate-600">
              Trạng thái Cầu nâng trực tiếp ({sortedBays.length} khoang)
            </h2>
            <Link
              to="/app/workshop/bays"
              className="text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
            >
              Quản lý Cầu nâng →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {sortedBays.map((bay) => {
              const isOccupied = bay.status === 'Occupied';
              const isMaintenance = bay.status === 'OutOfService';
              return (
                <div
                  key={bay.id}
                  className={cn(
                    'rounded-xl border p-2.5 text-xs transition-colors',
                    isOccupied
                      ? 'border-red-200 bg-red-50/40'
                      : isMaintenance
                        ? 'border-amber-200 bg-amber-50/40'
                        : 'border-emerald-200 bg-emerald-50/30',
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono-tech text-[11px] font-bold text-slate-800">
                      {bay.code}
                    </span>
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full shrink-0',
                        isOccupied
                          ? 'bg-red-500 animate-pulse'
                          : isMaintenance
                            ? 'bg-amber-500'
                            : 'bg-emerald-500',
                      )}
                    />
                  </div>
                  <div className="text-[11px] text-slate-600 truncate mt-0.5">{bay.name}</div>
                  {isOccupied && bay.currentRepairOrderId ? (
                    <Link
                      to={`/app/repair-orders/${bay.currentRepairOrderId}`}
                      className="mt-1.5 inline-flex items-center gap-1 font-mono-tech text-[11px] font-bold text-red-700 hover:underline"
                    >
                      {bay.currentDisplayPlate || bay.currentRoNumber}
                    </Link>
                  ) : (
                    <div className="mt-1.5 text-[11px] font-medium text-slate-500">
                      {isMaintenance ? 'Bảo trì' : 'Trống · Sẵn sàng'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5-Column Kanban Board */}
      {kanbanQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-96 rounded-2xl bg-white border border-[#E2E6EC] p-4 animate-pulse"
            />
          ))}
        </div>
      ) : kanbanQuery.isError ? (
        <div className="rounded-2xl bg-white border border-red-200 p-6 text-sm text-red-600">
          {getErrorMessage(kanbanQuery.error)}
        </div>
      ) : filteredColumns.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E6EC]">
          <EmptyState
            icon={<Wrench className="w-5 h-5" />}
            title="Chưa có dữ liệu bảng Kanban"
            description="Khi xưởng tiếp nhận xe vào lệnh sửa chữa, các cột điều phối sẽ hiển thị tại đây."
          />
        </div>
      ) : (
        <div className="overflow-x-auto pb-3">
          <div
            data-testid="workshop-kanban-board"
            className="grid grid-cols-5 min-w-[1320px] gap-4 items-start"
          >
            {filteredColumns.map((col) => {
              const accent = COLUMN_ACCENT_META[col.columnKey] ?? {
                headerBg: 'bg-slate-50',
                barClass: 'bg-slate-500',
                badgeTone: 'neutral' as const,
              };

              return (
                <section
                  key={col.columnKey}
                  data-kanban-column={col.columnKey}
                  className="rounded-2xl bg-[#F8FAFC] border border-[#E2E6EC] overflow-hidden flex flex-col max-h-[calc(100vh-230px)]"
                >
                  <div className={cn('h-1 w-full', accent.barClass)} />
                  <header
                    className={cn(
                      'px-3.5 py-3 border-b border-[#E2E6EC] flex items-center justify-between gap-2 shrink-0',
                      accent.headerBg,
                    )}
                  >
                    <h3 className="font-display text-sm font-bold text-[#0F141B] truncate">
                      {col.title}
                    </h3>
                    <Badge tone={accent.badgeTone}>{col.cards.length}</Badge>
                  </header>

                  <div className="p-3 space-y-3 overflow-y-auto flex-1">
                    {col.cards.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-white/60 py-8 px-3 text-center text-xs text-slate-400">
                        Không có lệnh nào
                      </div>
                    ) : (
                      col.cards.map((card) => (
                        <KanbanCard key={card.repairOrderId} card={card} />
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
