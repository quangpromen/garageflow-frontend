import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  Compass,
  Gauge,
  Paintbrush,
  Plus,
  Settings2,
  Wrench,
} from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { BayStatus, BayType, KanbanBayDto, ServiceBayDto } from '@/shared/types/api';
import { Badge, Button, EmptyState, LicensePlateBadge } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useAuth } from '../auth/AuthContext';
import { canCreateBay, canEditBay, canReadKanbanBays } from '../config/rbac';
import { ServiceBayFormModal } from './ServiceBayFormModal';
import { getServiceBays, getWorkshopKanbanBays } from './workshopApi';

const BAY_TYPE_META: Record<
  BayType,
  { label: string; tone: 'sky' | 'orange' | 'emerald' | 'neutral'; icon: typeof Wrench }
> = {
  QuickService: { label: 'Bảo dưỡng nhanh', tone: 'emerald', icon: Gauge },
  GeneralRepair: { label: 'Sửa chữa chung', tone: 'orange', icon: Wrench },
  Alignment: { label: 'Cân chỉnh 3D', tone: 'sky', icon: Compass },
  BodyPaint: { label: 'Đồng sơn', tone: 'neutral', icon: Paintbrush },
};

const BAY_STATUS_META: Record<
  BayStatus,
  { label: string; tone: 'emerald' | 'red' | 'amber'; borderClass: string; dotClass: string }
> = {
  Available: {
    label: 'Sẵn sàng đón xe',
    tone: 'emerald',
    borderClass: 'border-emerald-200 hover:border-emerald-300',
    dotClass: 'bg-emerald-500',
  },
  Occupied: {
    label: 'Đang sửa chữa',
    tone: 'red',
    borderClass: 'border-red-300 bg-red-50/20',
    dotClass: 'bg-red-500 animate-pulse',
  },
  OutOfService: {
    label: 'Đang bảo trì',
    tone: 'amber',
    borderClass: 'border-amber-200 bg-amber-50/20',
    dotClass: 'bg-amber-500',
  },
};

export function ServiceBaysPage() {
  const { user } = useAuth();
  const canCreate = user ? canCreateBay(user.role) : false;
  const canEdit = user ? canEditBay(user.role) : false;
  const canEnrichKanban = user ? canReadKanbanBays(user.role) : false;

  const [typeFilter, setTypeFilter] = useState<BayType | ''>('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingBay, setEditingBay] = useState<ServiceBayDto | null>(null);

  const baysQuery = useQuery({
    queryKey: ['erp', user?.role, 'workshop-bays'],
    queryFn: getServiceBays,
  });

  const kanbanBaysQuery = useQuery({
    queryKey: ['erp', user?.role, 'workshop-kanban-bays'],
    queryFn: getWorkshopKanbanBays,
    enabled: canEnrichKanban,
  });

  const mergedBays: KanbanBayDto[] = useMemo(() => {
    const rawBays = baysQuery.data ?? [];
    const kanbanMap = new Map((kanbanBaysQuery.data ?? []).map((b) => [b.id, b]));
    return [...rawBays]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((bay) => {
        const enriched = kanbanMap.get(bay.id);
        return {
          ...bay,
          currentRoNumber: enriched?.currentRoNumber ?? null,
          currentDisplayPlate: enriched?.currentDisplayPlate ?? null,
        };
      });
  }, [baysQuery.data, kanbanBaysQuery.data]);

  const filteredBays = useMemo(
    () => (typeFilter ? mergedBays.filter((b) => b.bayType === typeFilter) : mergedBays),
    [mergedBays, typeFilter],
  );

  const counts = useMemo(() => {
    const total = mergedBays.length;
    const available = mergedBays.filter((b) => b.status === 'Available').length;
    const occupied = mergedBays.filter((b) => b.status === 'Occupied').length;
    const maintenance = mergedBays.filter((b) => b.status === 'OutOfService').length;
    return { total, available, occupied, maintenance };
  }, [mergedBays]);

  function openCreate() {
    setEditingBay(null);
    setFormOpen(true);
  }

  function openEdit(bay: ServiceBayDto) {
    setEditingBay(bay);
    setFormOpen(true);
  }

  return (
    <div className="space-y-6">
      {/* KPI Telemetry Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs">
          <div className="text-xs text-slate-500">Tổng số khoang cầu</div>
          <div className="font-mono-tech text-2xl font-bold text-[#0F141B] mt-1">
            {counts.total}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-emerald-200 p-4 shadow-xs">
          <div className="text-xs text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Sẵn sàng đón xe
          </div>
          <div className="font-mono-tech text-2xl font-bold text-emerald-700 mt-1">
            {counts.available}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-red-200 p-4 shadow-xs">
          <div className="text-xs text-red-700 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            Đang có xe thi công
          </div>
          <div className="font-mono-tech text-2xl font-bold text-red-600 mt-1">
            {counts.occupied}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-amber-200 p-4 shadow-xs">
          <div className="text-xs text-amber-800">Đang bảo trì</div>
          <div className="font-mono-tech text-2xl font-bold text-amber-700 mt-1">
            {counts.maintenance}
          </div>
        </div>
      </div>

      {/* Filter & Actions */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 border border-[#E2E6EC]">
          <button
            type="button"
            onClick={() => setTypeFilter('')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all',
              typeFilter === ''
                ? 'bg-[#0F141B] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900',
            )}
          >
            Tất cả khoang
          </button>
          {(Object.keys(BAY_TYPE_META) as BayType[]).map((bt) => (
            <button
              key={bt}
              type="button"
              onClick={() => setTypeFilter(bt)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all',
                typeFilter === bt
                  ? 'bg-[#0F141B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {BAY_TYPE_META[bt].label}
            </button>
          ))}
        </div>

        {canCreate && (
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Thêm cầu nâng
          </Button>
        )}
      </div>

      {/* Visual Hydraulic Bay Floor Map */}
      {baysQuery.isLoading ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 rounded-2xl bg-white border border-[#E2E6EC] p-5 animate-pulse"
            />
          ))}
        </div>
      ) : baysQuery.isError ? (
        <div className="rounded-2xl bg-white border border-red-200 p-6 text-sm text-red-600">
          {getErrorMessage(baysQuery.error)}
        </div>
      ) : filteredBays.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E6EC]">
          <EmptyState
            icon={<Wrench className="w-5 h-5" />}
            title="Chưa có cầu nâng nào trong nhóm này"
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBays.map((bay) => {
            const typeMeta = BAY_TYPE_META[bay.bayType];
            const statusMeta = BAY_STATUS_META[bay.status];
            const Icon = typeMeta.icon;

            return (
              <article
                key={bay.id}
                className={cn(
                  'rounded-2xl bg-white border p-5 shadow-xs flex flex-col justify-between transition-all',
                  statusMeta.borderClass,
                )}
              >
                <div>
                  {/* Stencil Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-tech text-xs font-bold px-2.5 py-1 rounded-lg bg-[#0F141B] text-white tracking-wider">
                        {bay.code}
                      </span>
                      <Badge tone={typeMeta.tone}>
                        <Icon className="w-3 h-3" />
                        {typeMeta.label}
                      </Badge>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <span className={cn('h-2 w-2 rounded-full', statusMeta.dotClass)} />
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </div>
                  </div>

                  <h3 className="font-display text-base font-bold text-[#0F141B] mt-3.5">
                    {bay.name}
                  </h3>

                  {/* Occupied Vehicle Plate Slot */}
                  <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-3.5 min-h-[76px] flex items-center justify-between gap-3">
                    {bay.status === 'Occupied' ? (
                      <>
                        <div className="space-y-1">
                          <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                            Xe đang trên cầu
                          </div>
                          {bay.currentDisplayPlate ? (
                            <LicensePlateBadge plate={bay.currentDisplayPlate} size="md" />
                          ) : (
                            <span className="text-xs font-semibold text-red-700">
                              Đang khóa lệnh sửa chữa
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          {bay.currentRoNumber && (
                            <div className="font-mono-tech text-xs font-bold text-[#0F141B]">
                              {bay.currentRoNumber}
                            </div>
                          )}
                          {bay.currentDisplayPlate &&
                            user &&
                            (user.role === 'Admin' || user.role === 'ServiceAdvisor') && (
                              <Link
                                to={`/app/lookup?plate=${encodeURIComponent(bay.currentDisplayPlate)}`}
                                className="text-[11px] font-semibold text-[#EA580C] hover:underline mt-1 inline-block"
                              >
                                Xem hồ sơ xe →
                              </Link>
                            )}
                        </div>
                      </>
                    ) : bay.status === 'Available' ? (
                      <div className="w-full text-center text-xs text-emerald-700 font-medium">
                        Khoang trống — Sẵn sàng gán Lệnh sửa chữa (RO)
                      </div>
                    ) : (
                      <div className="w-full text-center text-xs text-amber-800 font-medium">
                        Khoang tạm ngưng để hiệu chuẩn / bảo dưỡng thiết bị
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="mt-4 pt-3 border-t border-[#E2E6EC] flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono-tech">Thứ tự #{bay.sortOrder}</span>
                  {canEdit ? (
                    <Button variant="outline" size="sm" onClick={() => openEdit(bay)}>
                      <Settings2 className="w-3.5 h-3.5" />
                      Cấu hình
                    </Button>
                  ) : (
                    <span className="text-[11px] text-slate-400">Chỉ xem trạng thái</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ServiceBayFormModal
        open={formOpen}
        editingBay={editingBay}
        onClose={() => setFormOpen(false)}
      />
    </div>
  );
}
