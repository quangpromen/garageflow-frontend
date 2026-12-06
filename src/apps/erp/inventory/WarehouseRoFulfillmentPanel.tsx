import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckSquare,
  MapPin,
  PackageCheck,
  RotateCcw,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { WarehouseRoPartDto } from '@/shared/types/api';
import { Badge, Button, EmptyState, Modal } from '@/shared/ui';
import { formatNumber, formatVnd } from '@/shared/utils/format';
import {
  APPROVAL_STATUS_META,
  FULFILLMENT_STATUS_META,
  LINE_TYPE_META,
} from '../repair-orders/roBadges';
import {
  confirmPartReturn,
  issuePartsForRo,
  receiveBuyInPart,
} from './inventoryApi';

interface WarehouseRoFulfillmentPanelProps {
  roId: string;
  roNumber: string;
  parts: WarehouseRoPartDto[];
  canFulfill: boolean;
}

export function WarehouseRoFulfillmentPanel({
  roId,
  roNumber,
  parts,
  canFulfill,
}: WarehouseRoFulfillmentPanelProps) {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [issueNotes, setIssueNotes] = useState('');

  const [buyInTarget, setBuyInTarget] = useState<WarehouseRoPartDto | null>(null);
  const [actualUnitCost, setActualUnitCost] = useState('');
  const [buyInError, setBuyInError] = useState<string | null>(null);

  const [returnTarget, setReturnTarget] = useState<WarehouseRoPartDto | null>(null);
  const [returnNotes, setReturnNotes] = useState('');
  const [returnError, setReturnError] = useState<string | null>(null);

  const issuableParts = parts.filter(
    (p) =>
      p.lineItemType === 'StockPart' &&
      p.approvalStatus === 'Approved' &&
      (p.fulfillmentStatus === 'Reserved' || p.fulfillmentStatus === 'Shortage'),
  );

  useEffect(() => {
    setSelectedIds(issuableParts.map((p) => p.id));
  }, [roId, parts.length]);

  const issueMutation = useMutation({
    mutationFn: () =>
      issuePartsForRo(roId, {
        lineItemIds: selectedIds.length > 0 ? selectedIds : null,
        notes: issueNotes.trim() || null,
      }),
    onSuccess: (res) => {
      toast.success(
        `Đã xuất kho ${res.issuedLines.length} phụ tùng cho ${res.roNumber} & khóa giá vốn WAC!`,
      );
      setIssueNotes('');
      queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const buyInMutation = useMutation({
    mutationFn: () => {
      const parsed =
        actualUnitCost.trim() === '' ? null : Math.max(0, Number(actualUnitCost) || 0);
      return receiveBuyInPart(roId, buyInTarget!.id, { actualUnitCost: parsed });
    },
    onSuccess: (res) => {
      toast.success(
        `Đã nhận hàng mua ngoài "${res.itemName}" (${formatVnd(res.unitCostSnapshot)})` +
          (res.apNumber ? ` · Sinh công nợ ${res.apNumber}` : ''),
      );
      setBuyInTarget(null);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => setBuyInError(getErrorMessage(err)),
  });

  const confirmReturnMutation = useMutation({
    mutationFn: () =>
      confirmPartReturn(roId, returnTarget!.id, {
        notes: returnNotes.trim() || 'Thủ kho kiểm nhận hàng nguyên vẹn, nhập lại kho',
      }),
    onSuccess: (res) => {
      toast.success(
        `Đã hoàn nhập ${formatNumber(res.returnedQty)} sản phẩm vào kho (Tồn mới: ${formatNumber(res.newOnHandQty)})`,
      );
      setReturnTarget(null);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => setReturnError(getErrorMessage(err)),
  });

  function toggleIssueSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function handleBuyInSubmit(e: FormEvent) {
    e.preventDefault();
    setBuyInError(null);
    buyInMutation.mutate();
  }

  function handleReturnSubmit(e: FormEvent) {
    e.preventDefault();
    setReturnError(null);
    confirmReturnMutation.mutate();
  }

  if (parts.length === 0) {
    return (
      <EmptyState
        icon={<PackageCheck className="w-5 h-5" />}
        title="Lệnh sửa chữa chưa có phụ tùng cần xử lý"
        description="Khi khách hàng duyệt báo giá có phụ tùng kho hoặc hàng mua ngoài, danh sách xuất/nhận sẽ hiển thị tại đây."
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Batch Issue Action Bar */}
      {canFulfill && issuableParts.length > 0 && (
        <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#9A3412] flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-[#EA580C]" />
              Có {issuableParts.length} dòng phụ tùng kho sẵn sàng xuất cho {roNumber}
            </div>
            <p className="text-[11px] text-orange-900/80">
              Khi bấm Xuất kho, hệ thống kiểm tra khóa <code>xmin</code>, trừ <code>OnHand</code> &{' '}
              <code>Reserved</code>, khóa cứng <code>UnitCostSnapshot = WAC</code> và ghi{' '}
              <code>IssueToRO</code> vào sổ cái.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <input
              type="text"
              value={issueNotes}
              onChange={(e) => setIssueNotes(e.target.value)}
              placeholder="Ghi chú phiếu xuất (tùy chọn)..."
              className="h-9 px-3 rounded-lg border border-orange-200 bg-white text-xs sm:w-52"
            />
            <Button
              size="sm"
              loading={issueMutation.isPending}
              disabled={selectedIds.length === 0}
              onClick={() => issueMutation.mutate()}
            >
              Xuất kho đã chọn ({selectedIds.length})
            </Button>
          </div>
        </div>
      )}

      {/* Parts Table (Zero Customer Selling Prices — AI-RULE-06) */}
      <div className="overflow-x-auto border border-[#E2E6EC] rounded-xl">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
              {canFulfill && <th className="py-3 px-3 w-10 text-center">Chọn</th>}
              <th className="py-3 px-4 font-semibold">SKU / Phụ tùng</th>
              <th className="py-3 px-4 font-semibold">Loại & Duyệt</th>
              <th className="py-3 px-4 font-semibold">Kệ kho / NCC</th>
              <th className="py-3 px-4 font-semibold text-right">SL (Đặt / Giữ / Xuất)</th>
              <th className="py-3 px-4 font-semibold">Trạng thái Kho</th>
              {canFulfill && <th className="py-3 px-4 font-semibold text-right">Thao tác Kho</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E6EC]">
            {parts.map((p) => {
              const isIssuable =
                p.lineItemType === 'StockPart' &&
                p.approvalStatus === 'Approved' &&
                (p.fulfillmentStatus === 'Reserved' || p.fulfillmentStatus === 'Shortage');
              const isBuyInWaiting =
                p.lineItemType === 'BuyInPart' &&
                p.approvalStatus === 'Approved' &&
                p.fulfillmentStatus === 'OrderedBuyIn';
              const isReturnPending = p.fulfillmentStatus === 'ReturnPending';

              const lineTypeMeta = LINE_TYPE_META[p.lineItemType];
              const appMeta = APPROVAL_STATUS_META[p.approvalStatus];
              const fulMeta = FULFILLMENT_STATUS_META[p.fulfillmentStatus];

              return (
                <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                  {canFulfill && (
                    <td className="py-3.5 px-3 text-center">
                      {isIssuable ? (
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleIssueSelect(p.id)}
                          className="h-4 w-4 accent-[#EA580C] cursor-pointer"
                        />
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                  )}

                  <td className="py-3.5 px-4">
                    <div className="font-mono-tech text-xs font-bold text-[#0F141B]">{p.sku}</div>
                    <div className="font-medium text-slate-900 mt-0.5">{p.itemName}</div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <Badge tone={lineTypeMeta.tone}>{lineTypeMeta.label}</Badge>
                      <Badge tone={appMeta.tone}>{appMeta.label}</Badge>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-xs">
                    {p.shelfLocation ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-[#E2E6EC] px-2 py-0.5 font-mono-tech font-semibold text-slate-700">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        {p.shelfLocation}
                      </span>
                    ) : p.supplierName ? (
                      <span className="inline-flex items-center gap-1 text-slate-700">
                        <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {p.supplierName}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right font-mono-tech text-xs whitespace-nowrap">
                    <div className="font-bold text-slate-900">
                      {formatNumber(p.quantity)} {p.unit}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Giữ: {formatNumber(p.reservedQty)} · Xuất: {formatNumber(p.issuedQty)}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <Badge tone={fulMeta.tone}>{fulMeta.label}</Badge>
                  </td>

                  {canFulfill && (
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {isBuyInWaiting && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setBuyInTarget(p);
                            setActualUnitCost('');
                            setBuyInError(null);
                          }}
                        >
                          <Truck className="w-3.5 h-3.5" />
                          Nhận hàng ngoài
                        </Button>
                      )}
                      {isReturnPending && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setReturnTarget(p);
                            setReturnNotes('');
                            setReturnError(null);
                          }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Xác nhận hoàn nhập
                        </Button>
                      )}
                      {!isBuyInWaiting && !isReturnPending && (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal: Receive Buy-In Part */}
      <Modal
        open={Boolean(buyInTarget)}
        onClose={() => setBuyInTarget(null)}
        title="Xác nhận Nhận Hàng Mua Ngoài (BuyInPart)"
        subtitle={buyInTarget ? `${buyInTarget.sku} · ${buyInTarget.itemName}` : undefined}
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setBuyInTarget(null)}
              disabled={buyInMutation.isPending}
            >
              Hủy
            </Button>
            <Button type="submit" form="receive-buyin-form" loading={buyInMutation.isPending}>
              Xác nhận đã nhận & Ghi công nợ AP
            </Button>
          </>
        }
      >
        <form id="receive-buyin-form" onSubmit={handleBuyInSubmit} className="space-y-4">
          {buyInError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {buyInError}
            </div>
          )}

          <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900">
            Hàng mua ngoài không đưa vào tồn kho nội bộ <code>parts</code>, khóa cứng giá vốn{' '}
            <code>UnitCostSnapshot</code> và tự động sinh Công nợ Phải trả (<code>AP</code>) cho
            Nhà cung cấp <strong>{buyInTarget?.supplierName}</strong>.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Đơn giá nhập thực tế trên hóa đơn giao hàng (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={actualUnitCost}
              onChange={(e) => setActualUnitCost(e.target.value)}
              placeholder="Để trống nếu giữ đúng giá nhập dự kiến khi báo giá"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech"
            />
          </div>
        </form>
      </Modal>

      {/* Modal: Confirm Partial Part Return */}
      <Modal
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title="Xác nhận Hoàn nhập Kho (ReturnFromRO)"
        subtitle={returnTarget ? `${returnTarget.sku} · ${returnTarget.itemName}` : undefined}
        size="md"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setReturnTarget(null)}
              disabled={confirmReturnMutation.isPending}
            >
              Đóng
            </Button>
            <Button
              type="submit"
              form="confirm-return-form"
              loading={confirmReturnMutation.isPending}
            >
              Xác nhận nhập lại kho
            </Button>
          </>
        }
      >
        <form id="confirm-return-form" onSubmit={handleReturnSubmit} className="space-y-4">
          {returnError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {returnError}
            </div>
          )}

          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
            Xác nhận hàng nguyên vẹn sẽ cộng trả{' '}
            <strong className="font-mono-tech">{formatNumber(returnTarget?.issuedQty)}</strong>{' '}
            {returnTarget?.unit} vào <code>OnHandQty</code>, ghi <code>ReturnFromRO</code> vào sổ
            cái theo đúng giá vốn lúc xuất và khấu trừ khỏi hóa đơn RO.
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ghi chú kiểm nhận của Thủ kho
            </label>
            <input
              type="text"
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
              placeholder="Hàng nguyên tem hộp, nhập lại kệ..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
