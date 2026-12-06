import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { PartCatalogItemDto, StockMovementType } from '@/shared/types/api';
import { Badge, Button, EmptyState, Modal, Pagination, TableSkeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { STOCK_MOVEMENT_META } from '../repair-orders/roBadges';
import { getPartLedger } from './inventoryApi';

interface PartLedgerModalProps {
  part: PartCatalogItemDto | null;
  onClose: () => void;
}

const MOVEMENT_FILTERS: Array<{ value: StockMovementType | ''; label: string }> = [
  { value: '', label: 'Tất cả nghiệp vụ' },
  { value: 'PurchaseIn', label: 'Nhập kho NCC' },
  { value: 'ReserveForRO', label: 'Giữ chỗ cho RO' },
  { value: 'ReleaseReserve', label: 'Nhả giữ chỗ' },
  { value: 'IssueToRO', label: 'Xuất kho cho RO' },
  { value: 'ReturnFromRO', label: 'Hoàn nhập từ RO' },
  { value: 'AdjustmentIn', label: 'Kiểm kê tăng' },
  { value: 'AdjustmentOut', label: 'Kiểm kê giảm' },
];

export function PartLedgerModal({ part, onClose }: PartLedgerModalProps) {
  const { user } = useAuth();
  const [movementType, setMovementType] = useState<StockMovementType | ''>('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!part) return;
    setMovementType('');
    setPage(1);
  }, [part?.id]);

  const ledgerQuery = useQuery({
    queryKey: ['erp', user?.role, 'part-ledger', part?.id, movementType, page],
    queryFn: () =>
      getPartLedger({
        partId: part!.id,
        movementType,
        page,
        pageSize: 10,
      }),
    enabled: Boolean(part),
  });

  const data = ledgerQuery.data;

  return (
    <Modal
      open={Boolean(part)}
      onClose={onClose}
      title={part ? `Thẻ kho Bất biến — ${part.sku}` : 'Thẻ kho Bất biến'}
      subtitle={
        part
          ? `${part.name} · Tồn hiện tại: OnHand ${formatNumber(part.onHandQty)} | Reserved ${formatNumber(part.reservedQty)} | Available ${formatNumber(part.availableQty)}`
          : undefined
      }
      size="xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-slate-500">
            Sổ cái <code>stock_ledger</code> chỉ cho phép <strong>INSERT (Append-only)</strong>, đối
            chiếu mọi biến động <code>OnHand</code> & <code>Reserved</code>.
          </div>

          <select
            value={movementType}
            onChange={(e) => {
              setMovementType(e.target.value as StockMovementType | '');
              setPage(1);
            }}
            className="h-9 px-3 rounded-lg border border-[#E2E6EC] bg-white text-xs font-medium"
          >
            {MOVEMENT_FILTERS.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] overflow-hidden">
          {ledgerQuery.isLoading ? (
            <TableSkeleton rows={5} cols={7} />
          ) : ledgerQuery.isError ? (
            <div className="p-6 text-xs text-red-600">{getErrorMessage(ledgerQuery.error)}</div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={<History className="w-5 h-5" />}
              title="Chưa có bút toán thẻ kho"
              description="Chưa có giao dịch nhập, giữ chỗ, xuất kho hoặc kiểm kê nào khớp bộ lọc."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-2.5 px-3 font-semibold">Thời gian</th>
                      <th className="py-2.5 px-3 font-semibold">Nghiệp vụ</th>
                      <th className="py-2.5 px-3 font-semibold">Chứng từ</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Δ OnHand</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Δ Reserved</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Số dư sau GD</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Đơn giá vốn</th>
                      <th className="py-2.5 px-3 font-semibold">Người thực hiện</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {data.items.map((row) => {
                      const mvMeta = STOCK_MOVEMENT_META[row.movementType];
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono-tech text-slate-500 whitespace-nowrap">
                            {formatDateTime(row.createdAt)}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <Badge tone={mvMeta.tone}>{mvMeta.label}</Badge>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-mono-tech font-bold text-[#0F141B]">
                              {row.referenceCode}
                            </div>
                            {row.notes && (
                              <div className="text-[11px] text-slate-500 max-w-[200px] truncate">
                                {row.notes}
                              </div>
                            )}
                          </td>
                          <td
                            className={cn(
                              'py-2.5 px-3 text-right font-mono-tech font-bold whitespace-nowrap',
                              row.onHandDelta > 0
                                ? 'text-emerald-700'
                                : row.onHandDelta < 0
                                  ? 'text-red-600'
                                  : 'text-slate-400',
                            )}
                          >
                            {row.onHandDelta > 0 ? `+${formatNumber(row.onHandDelta)}` : formatNumber(row.onHandDelta)}
                          </td>
                          <td
                            className={cn(
                              'py-2.5 px-3 text-right font-mono-tech font-bold whitespace-nowrap',
                              row.reservedDelta > 0
                                ? 'text-amber-700'
                                : row.reservedDelta < 0
                                  ? 'text-sky-700'
                                  : 'text-slate-400',
                            )}
                          >
                            {row.reservedDelta > 0
                              ? `+${formatNumber(row.reservedDelta)}`
                              : formatNumber(row.reservedDelta)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech whitespace-nowrap">
                            <span className="font-semibold text-slate-900">
                              OH: {formatNumber(row.onHandBalanceAfter)}
                            </span>
                            <span className="text-slate-400 mx-1">/</span>
                            <span className="text-amber-700">
                              RS: {formatNumber(row.reservedBalanceAfter)}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech font-semibold text-slate-800 whitespace-nowrap">
                            {formatVnd(row.unitCost)}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                            {row.performedByName || 'Hệ thống / DVI'}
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
      </div>
    </Modal>
  );
}
