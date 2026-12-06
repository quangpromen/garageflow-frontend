import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  EyeOff,
  FileText,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import {
  hasRoGrandTotal,
  hasRoNetProfitPreview,
  isWarehouseRoListItem,
  type RepairOrderStatus,
} from '@/shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  LicensePlateBadge,
  Pagination,
  TableSkeleton,
} from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatOdo, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import {
  canManageRepairOrders,
  canViewRoCostsAndProfit,
  canViewRoFinancials,
} from '../config/rbac';
import { CreateRepairOrderModal } from './CreateRepairOrderModal';
import { getRepairOrders } from './repairOrdersApi';
import { KANBAN_STAGE_META, RO_STATUS_META } from './roBadges';

const STATUS_FILTERS: Array<{ value: RepairOrderStatus | ''; label: string }> = [
  { value: '', label: 'Tất cả' },
  { value: 'Received', label: 'Tiếp nhận' },
  { value: 'Quoted', label: 'Đã báo giá' },
  { value: 'Approved', label: 'Đã duyệt' },
  { value: 'InProgress', label: 'Đang sửa' },
  { value: 'QC', label: 'Chờ QC' },
  { value: 'Completed', label: 'Chờ thu' },
  { value: 'Paid', label: 'Đã thu tiền' },
  { value: 'Cancelled', label: 'Đã hủy' },
  { value: 'Expired', label: 'Quá hạn' },
];

export function RepairOrdersPage() {
  const { user } = useAuth();
  const canCreate = user ? canManageRepairOrders(user.role) : false;
  const showFinancials = user ? canViewRoFinancials(user.role) : false;
  const showNetProfit = user ? canViewRoCostsAndProfit(user.role) : false;

  const [statusFilter, setStatusFilter] = useState<RepairOrderStatus | ''>('');
  const [plateInput, setPlateInput] = useState('');
  const [debouncedPlate, setDebouncedPlate] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedPlate(plateInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [plateInput]);

  const rosQuery = useQuery({
    queryKey: ['erp', user?.role, 'repair-orders', statusFilter, debouncedPlate, page],
    queryFn: () =>
      getRepairOrders({
        status: statusFilter,
        plate: debouncedPlate,
        page,
        pageSize: 12,
      }),
  });

  const data = rosQuery.data;

  return (
    <div className="space-y-5">
      {/* AI-RULE-06 Role Shaping Banner */}
      {showNetProfit ? (
        <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A3412]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>
              <strong>Chế độ Chủ Gara (Admin):</strong> Hiển thị đầy đủ{' '}
              <code>NetProfitPreview</code> (Lãi ròng dự kiến) và giá vốn trên từng RO.
            </span>
          </div>
          <Badge tone="orange">AdminRoListItemDto</Badge>
        </div>
      ) : (
        <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-900">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-sky-700 shrink-0" />
            <span>
              <strong>Physical DTO Masking (AI-RULE-06):</strong>{' '}
              {user?.role === 'WarehouseKeeper'
                ? 'Thủ kho chỉ nhận thông tin xe, cầu nâng & số phụ tùng chờ xuất (ẩn sạch giá bán & lãi gộp).'
                : 'Cố vấn Dịch vụ chỉ nhận doanh thu bán hàng (Backend loại bỏ hoàn toàn giá vốn & NetProfitPreview).'}
            </span>
          </div>
          <Badge tone="sky">
            {user?.role === 'WarehouseKeeper' ? 'WarehouseRoListItemDto' : 'AdvisorRoListItemDto'}
          </Badge>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 shadow-xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={plateInput}
              onChange={(e) => setPlateInput(e.target.value)}
              placeholder="Tìm theo biển số xe (vd: 30K-568.99)..."
              className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          {canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              Tiếp nhận Xe (Tạo RO)
            </Button>
          )}
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st.value;
            return (
              <button
                key={st.label}
                type="button"
                onClick={() => {
                  setStatusFilter(st.value);
                  setPage(1);
                }}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer',
                  active
                    ? 'bg-[#0F141B] text-white border-[#0F141B]'
                    : 'bg-slate-50 text-slate-600 border-[#E2E6EC] hover:bg-white hover:text-slate-900',
                )}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs">
        {rosQuery.isLoading ? (
          <TableSkeleton rows={6} cols={showNetProfit ? 8 : 7} />
        ) : rosQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(rosQuery.error)}</div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-5 h-5" />}
            title="Chưa có Lệnh Sửa chữa nào phù hợp"
            description="Thử chọn trạng thái khác hoặc tìm lại theo biển số xe."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Mã RO</th>
                    <th className="py-3 px-4 font-semibold">Xe & Biển số</th>
                    {showFinancials ? (
                      <th className="py-3 px-4 font-semibold">Khách hàng</th>
                    ) : (
                      <th className="py-3 px-4 font-semibold">Cầu nâng</th>
                    )}
                    <th className="py-3 px-4 font-semibold">Trạng thái RO</th>
                    <th className="py-3 px-4 font-semibold">Cột Kanban</th>
                    {showFinancials ? (
                      <th className="py-3 px-4 font-semibold text-right">Tổng tiền</th>
                    ) : (
                      <th className="py-3 px-4 font-semibold text-right">PT chờ xử lý</th>
                    )}
                    {showNetProfit && (
                      <th className="py-3 px-4 font-semibold text-right text-[#C2410C] bg-orange-50/60">
                        Lãi ròng dự kiến
                      </th>
                    )}
                    <th className="py-3 px-4 font-semibold text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {data.items.map((ro) => {
                    const statusMeta = RO_STATUS_META[ro.status];
                    const kanbanMeta = KANBAN_STAGE_META[ro.kanbanStage];

                    return (
                      <tr key={ro.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Link
                            to={`/app/repair-orders/${ro.id}`}
                            className="font-mono-tech text-xs font-bold text-[#EA580C] hover:underline"
                          >
                            {ro.roNumber}
                          </Link>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {formatDateTime(ro.receivedAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <LicensePlateBadge plate={ro.displayPlate} size="sm" />
                            <div>
                              <div className="font-semibold text-[#0F141B]">
                                {ro.vehicleBrandModel}
                              </div>
                              {'intakeOdo' in ro && (
                                <div className="font-mono-tech text-[11px] text-slate-500">
                                  ODO: {formatOdo(ro.intakeOdo)}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {showFinancials && 'customerName' in ro ? (
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-900">{ro.customerName}</div>
                            <div className="font-mono-tech text-xs text-slate-500">
                              {ro.customerPhone}
                            </div>
                          </td>
                        ) : (
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            {'serviceBayName' in ro && ro.serviceBayName ? ro.serviceBayName : '—'}
                          </td>
                        )}

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge tone={kanbanMeta.tone}>{kanbanMeta.label}</Badge>
                        </td>

                        {showFinancials ? (
                          <td className="py-3.5 px-4 text-right font-mono-tech font-bold text-slate-900 whitespace-nowrap">
                            {hasRoGrandTotal(ro) ? formatVnd(ro.grandTotalAmount) : '—'}
                          </td>
                        ) : (
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {isWarehouseRoListItem(ro) ? (
                              <Badge tone={ro.pendingPartsCount > 0 ? 'amber' : 'neutral'}>
                                {ro.pendingPartsCount} dòng chờ
                              </Badge>
                            ) : (
                              '—'
                            )}
                          </td>
                        )}

                        {showNetProfit && (
                          <td className="py-3.5 px-4 text-right font-mono-tech font-bold text-emerald-700 bg-orange-50/40 whitespace-nowrap">
                            {hasRoNetProfitPreview(ro) ? formatVnd(ro.netProfitPreview) : '—'}
                          </td>
                        )}

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Link to={`/app/repair-orders/${ro.id}`}>
                            <Button size="sm" variant="outline">
                              Mở RO
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              pageSize={data.pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <CreateRepairOrderModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
