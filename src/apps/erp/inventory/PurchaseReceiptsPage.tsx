import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, PackagePlus, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import { hasWeightedAvgCost, type PurchaseReceiptDto } from '@/shared/types/api';
import { Badge, Button } from '@/shared/ui';
import { cleanOptionalString, formatDateTime, formatNumber, formatVnd } from '@/shared/utils/format';
import { calculateMovingWacPreview } from '@/shared/utils/pricing';
import { useAuth } from '../auth/AuthContext';
import { canViewWac } from '../config/rbac';
import { createPurchaseReceipt, getParts, getSuppliers } from './inventoryApi';

interface ReceiptLineDraft {
  localId: string;
  partId: string;
  quantity: string;
  importUnitCost: string;
}

function createEmptyLine(): ReceiptLineDraft {
  return {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    partId: '',
    quantity: '1',
    importUnitCost: '0',
  };
}

export function PurchaseReceiptsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user ? canViewWac(user.role) : false;

  const [supplierId, setSupplierId] = useState('');
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<ReceiptLineDraft[]>([createEmptyLine()]);
  const [formError, setFormError] = useState<string | null>(null);
  const [lastReceipt, setLastReceipt] = useState<PurchaseReceiptDto | null>(null);

  const suppliersQuery = useQuery({
    queryKey: ['erp', user?.role, 'suppliers-receipt-select'],
    queryFn: () => getSuppliers({ isActive: true, page: 1, pageSize: 100 }),
  });

  const partsQuery = useQuery({
    queryKey: ['erp', user?.role, 'parts-receipt-select'],
    queryFn: () => getParts({ isActive: true, page: 1, pageSize: 100 }),
  });

  const suppliers = suppliersQuery.data?.items ?? [];
  const parts = partsQuery.data?.items ?? [];
  const partMap = new Map(parts.map((p) => [p.id, p]));

  function updateLine(localId: string, patch: Partial<ReceiptLineDraft>) {
    setLines((prev) => prev.map((l) => (l.localId === localId ? { ...l, ...patch } : l)));
  }

  function handleSelectPart(localId: string, partId: string) {
    const part = partMap.get(partId);
    const defaultCost =
      part && hasWeightedAvgCost(part)
        ? String(Math.round(part.weightedAvgCost))
        : part
          ? String(Math.round(part.defaultSellPrice * 0.7))
          : '0';
    updateLine(localId, { partId, importUnitCost: defaultCost });
  }

  const grandTotal = lines.reduce((sum, l) => {
    const qty = Math.max(0, Number(l.quantity) || 0);
    const cost = Math.max(0, Number(l.importUnitCost) || 0);
    return sum + Math.round(qty * cost);
  }, 0);

  const mutation = useMutation({
    mutationFn: () =>
      createPurchaseReceipt({
        supplierId,
        supplierInvoiceNo: cleanOptionalString(supplierInvoiceNo),
        notes: cleanOptionalString(notes),
        items: lines.map((l) => ({
          partId: l.partId,
          quantity: Math.max(0.01, Number(l.quantity) || 1),
          importUnitCost: Math.max(0, Number(l.importUnitCost) || 0),
        })),
      }),
    onSuccess: (receipt) => {
      toast.success(
        `Đã nhập kho ${receipt.receiptNumber} (${formatVnd(receipt.totalAmount)})` +
          (receipt.apNumber ? ` · Công nợ ${receipt.apNumber}` : ''),
      );
      setLastReceipt(receipt);
      setSupplierInvoiceNo('');
      setNotes('');
      setLines([createEmptyLine()]);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!supplierId) {
      setFormError('Vui lòng chọn Nhà cung cấp.');
      return;
    }
    if (lines.length === 0) {
      setFormError('Phiếu nhập cần ít nhất 1 mặt hàng.');
      return;
    }
    for (const [idx, l] of lines.entries()) {
      if (!l.partId) {
        setFormError(`Dòng #${idx + 1}: Chưa chọn mã phụ tùng.`);
        return;
      }
      if ((Number(l.quantity) || 0) <= 0) {
        setFormError(`Dòng #${idx + 1}: Số lượng nhập phải > 0.`);
        return;
      }
    }
    mutation.mutate();
  }

  return (
    <div className="space-y-6">
      {/* Last Created Receipt Summary Banner */}
      {lastReceipt && (
        <section className="rounded-2xl border-2 border-emerald-500/70 bg-emerald-50 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700" />
              <div>
                <div className="font-display font-bold text-sm text-emerald-950">
                  Phiếu Nhập kho Thành công: {lastReceipt.receiptNumber}
                </div>
                <div className="text-xs text-emerald-800">
                  NCC: {lastReceipt.supplierName} · Lúc {formatDateTime(lastReceipt.receivedAt)}
                  {lastReceipt.apNumber ? ` · Đã sinh công nợ phải trả ${lastReceipt.apNumber}` : ''}
                </div>
              </div>
            </div>
            <div className="font-mono-tech text-base font-bold text-emerald-950">
              Tổng tiền: {formatVnd(lastReceipt.totalAmount)}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {lastReceipt.items.map((it) => (
              <div
                key={it.id}
                className="rounded-xl bg-white border border-emerald-200 p-3 text-xs space-y-1"
              >
                <div className="font-mono-tech font-bold text-slate-900">{it.sku}</div>
                <div className="text-slate-700 truncate">{it.partName}</div>
                <div className="font-mono-tech text-emerald-700 font-semibold">
                  +{formatNumber(it.quantity)} · Tồn mới: {formatNumber(it.newOnHandQty)} · WAC mới:{' '}
                  {formatVnd(it.newWeightedAvgCost)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Purchase Receipt Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#E2E6EC] p-6 shadow-xs space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E6EC]">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center">
              <PackagePlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#0F141B]">
                Tạo Phiếu Nhập kho Nhà cung cấp
              </h2>
              <p className="text-xs text-slate-500">
                Tính lại Giá vốn Bình quân Gia quyền (WAC) · Ghi PurchaseIn vào Sổ cái · Tự động
                sinh Công nợ Phải trả (AP)
              </p>
            </div>
          </div>
          <Badge tone="orange">FR-INV-02 · Moving WAC</Badge>
        </div>

        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nhà cung cấp <span className="text-red-500">*</span>
            </label>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            >
              <option value="">-- Chọn Nhà cung cấp --</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.name} (Hạn {s.paymentTermDays}d)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Số Hóa đơn NCC (tùy chọn)
            </label>
            <input
              type="text"
              value={supplierInvoiceNo}
              onChange={(e) => setSupplierInvoiceNo(e.target.value)}
              placeholder="HD-NCC-2026-001"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ghi chú</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nhập bổ sung hàng định kỳ..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        {/* Line Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Danh sách phụ tùng nhập ({lines.length} dòng)
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setLines((prev) => [...prev, createEmptyLine()])}
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm dòng hàng
            </Button>
          </div>

          <div className="space-y-2.5">
            {lines.map((line, idx) => {
              const selectedPart = line.partId ? partMap.get(line.partId) : undefined;
              const currentWac =
                selectedPart && hasWeightedAvgCost(selectedPart)
                  ? selectedPart.weightedAvgCost
                  : 0;
              const preview = selectedPart
                ? calculateMovingWacPreview(
                    selectedPart.onHandQty,
                    currentWac,
                    Number(line.quantity) || 0,
                    Number(line.importUnitCost) || 0,
                  )
                : null;

              return (
                <div
                  key={line.localId}
                  className="rounded-xl border border-[#E2E6EC] bg-slate-50/60 p-3.5 grid sm:grid-cols-12 gap-3 items-center"
                >
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      #{idx + 1} · Mã phụ tùng
                    </label>
                    <select
                      value={line.partId}
                      onChange={(e) => handleSelectPart(line.localId, e.target.value)}
                      className="w-full h-9.5 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs"
                    >
                      <option value="">-- Chọn phụ tùng --</option>
                      {parts.map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.sku}] {p.name} (Tồn: {formatNumber(p.onHandQty)} {p.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      SL nhập
                    </label>
                    <input
                      type="number"
                      min={0.01}
                      step={1}
                      value={line.quantity}
                      onChange={(e) => updateLine(line.localId, { quantity: e.target.value })}
                      className="w-full h-9.5 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Đơn giá nhập (VNĐ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={line.importUnitCost}
                      onChange={(e) =>
                        updateLine(line.localId, { importUnitCost: e.target.value })
                      }
                      className="w-full h-9.5 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-center justify-between gap-2 pt-4 sm:pt-0">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">Thành tiền</div>
                      <div className="font-mono-tech text-xs font-bold text-[#0F141B]">
                        {formatVnd(preview?.lineTotal ?? 0)}
                      </div>
                      {isAdmin && preview && (
                        <div className="font-mono-tech text-[10px] text-emerald-700">
                          WAC mới ≈ {formatVnd(preview.newWeightedAvgCost)}
                        </div>
                      )}
                    </div>
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((l) => l.localId !== line.localId))
                        }
                        className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#E2E6EC] flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm">
            Tổng giá trị Phiếu nhập (ghi tăng Công nợ AP):{' '}
            <span className="font-mono-tech text-lg font-bold text-[#EA580C]">
              {formatVnd(grandTotal)}
            </span>
          </div>

          <Button type="submit" loading={mutation.isPending}>
            <PackagePlus className="w-4 h-4" />
            Xác nhận Nhập kho & Cập nhật WAC
          </Button>
        </div>
      </form>
    </div>
  );
}
