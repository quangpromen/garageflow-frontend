import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Boxes, ExternalLink } from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import { isWarehouseRoDetail, isWarehouseRoListItem } from '@/shared/types/api';
import { Badge, EmptyState, LicensePlateBadge } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useAuth } from '../auth/AuthContext';
import { canFulfillWarehouseParts } from '../config/rbac';
import { getRepairOrderById, getRepairOrders } from '../repair-orders/repairOrdersApi';
import { KANBAN_STAGE_META, RO_STATUS_META } from '../repair-orders/roBadges';
import { WarehouseRoFulfillmentPanel } from './WarehouseRoFulfillmentPanel';

export function WarehouseFulfillmentPage() {
  const { user } = useAuth();
  const canFulfill = user ? canFulfillWarehouseParts(user.role) : false;

  const approvedQuery = useQuery({
    queryKey: ['erp', user?.role, 'warehouse-ros-approved'],
    queryFn: () => getRepairOrders({ status: 'Approved', page: 1, pageSize: 50 }),
  });

  const inProgressQuery = useQuery({
    queryKey: ['erp', user?.role, 'warehouse-ros-inprogress'],
    queryFn: () => getRepairOrders({ status: 'InProgress', page: 1, pageSize: 50 }),
  });

  const roList = useMemo(() => {
    const combined = [
      ...(approvedQuery.data?.items ?? []),
      ...(inProgressQuery.data?.items ?? []),
    ];
    return combined.sort((a, b) => {
      const aPend = isWarehouseRoListItem(a) ? a.pendingPartsCount : 0;
      const bPend = isWarehouseRoListItem(b) ? b.pendingPartsCount : 0;
      return bPend - aPend;
    });
  }, [approvedQuery.data, inProgressQuery.data]);

  const [selectedRoId, setSelectedRoId] = useState<string>('');

  useEffect(() => {
    if (!selectedRoId && roList.length > 0) {
      setSelectedRoId(roList[0].id);
    }
  }, [roList, selectedRoId]);

  const detailQuery = useQuery({
    queryKey: ['erp', user?.role, 'repair-order-detail', selectedRoId],
    queryFn: () => getRepairOrderById(selectedRoId),
    enabled: Boolean(selectedRoId),
  });

  const detail = detailQuery.data;

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Left Queue: Active ROs */}
      <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs flex flex-col max-h-[75vh]">
        <div className="px-4 py-3.5 border-b border-[#E2E6EC] bg-slate-50/70 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F141B]">
            <Boxes className="w-4 h-4 text-[#EA580C]" />
            Lệnh đang xử lý ({roList.length})
          </div>
          <Badge tone="neutral">Approved / InProgress</Badge>
        </div>

        <div className="divide-y divide-[#E2E6EC] overflow-y-auto flex-1">
          {approvedQuery.isLoading || inProgressQuery.isLoading ? (
            <div className="p-6 text-xs text-slate-500">Đang tải danh sách lệnh...</div>
          ) : roList.length === 0 ? (
            <EmptyState
              icon={<Boxes className="w-5 h-5" />}
              title="Không có lệnh nào đang mở"
            />
          ) : (
            roList.map((ro) => {
              const active = ro.id === selectedRoId;
              const pendingCount = isWarehouseRoListItem(ro) ? ro.pendingPartsCount : 0;
              const stMeta = RO_STATUS_META[ro.status];
              return (
                <button
                  key={ro.id}
                  type="button"
                  onClick={() => setSelectedRoId(ro.id)}
                  className={cn(
                    'w-full text-left p-4 transition-colors cursor-pointer space-y-2',
                    active ? 'bg-orange-50/80 border-l-4 border-[#EA580C]' : 'hover:bg-slate-50',
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-xs font-bold text-[#0F141B]">
                      {ro.roNumber}
                    </span>
                    <Badge tone={pendingCount > 0 ? 'amber' : 'emerald'}>
                      {pendingCount > 0 ? `${pendingCount} chờ xuất/nhận` : 'Đã đủ đồ'}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <LicensePlateBadge plate={ro.displayPlate} size="sm" />
                    <Badge tone={stMeta.tone}>{stMeta.label}</Badge>
                  </div>
                  <div className="text-xs text-slate-600 truncate">{ro.vehicleBrandModel}</div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Workbench */}
      <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-4">
        {!selectedRoId ? (
          <EmptyState
            icon={<Boxes className="w-5 h-5" />}
            title="Chọn một Lệnh Sửa chữa bên trái để xuất kho / nhận hàng mua ngoài"
          />
        ) : detailQuery.isLoading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Đang tải danh sách phụ tùng của RO...
          </div>
        ) : detailQuery.isError ? (
          <div className="p-4 text-xs text-red-600">{getErrorMessage(detailQuery.error)}</div>
        ) : detail && isWarehouseRoDetail(detail) ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E6EC]">
              <div className="flex items-center gap-3">
                <LicensePlateBadge plate={detail.displayPlate} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech font-bold text-[#0F141B]">
                      {detail.roNumber}
                    </span>
                    <Badge tone={KANBAN_STAGE_META[detail.kanbanStage].tone}>
                      {KANBAN_STAGE_META[detail.kanbanStage].label}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-500">
                    {detail.vehicleBrandModel} · Cố vấn: {detail.serviceAdvisorName}
                  </div>
                </div>
              </div>

              <Link
                to={`/app/repair-orders/${detail.id}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline"
              >
                Mở hồ sơ RO
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <WarehouseRoFulfillmentPanel
              roId={detail.id}
              roNumber={detail.roNumber}
              parts={detail.parts}
              canFulfill={canFulfill}
            />
          </>
        ) : (
          <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-900">
            Bạn đang xem ở vai trò <strong>{user?.role}</strong> — hãy mở trực tiếp{' '}
            <Link to={`/app/repair-orders/${selectedRoId}`} className="underline font-semibold">
              Chi tiết RO
            </Link>{' '}
            hoặc chuyển sang <strong>Thủ kho</strong> trên thanh Demo Role Switcher để dùng giao diện
            xuất kho chuyên dụng.
          </div>
        )}
      </section>
    </div>
  );
}
