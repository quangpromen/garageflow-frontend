import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { PartCatalogItemDto } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { formatNumber } from '@/shared/utils/format';
import { adjustPartStock } from './inventoryApi';

interface StockAdjustmentModalProps {
  part: PartCatalogItemDto | null;
  onClose: () => void;
}

export function StockAdjustmentModal({ part, onClose }: StockAdjustmentModalProps) {
  const queryClient = useQueryClient();
  const [delta, setDelta] = useState('0');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!part) return;
    setDelta('0');
    setReason('');
    setFormError(null);
  }, [part?.id]);

  const parsedDelta = Number(delta) || 0;
  const projectedOnHand = (part?.onHandQty ?? 0) + parsedDelta;
  const invalidInvariant = projectedOnHand < (part?.reservedQty ?? 0);

  const mutation = useMutation({
    mutationFn: () =>
      adjustPartStock(part!.id, {
        delta: parsedDelta,
        reason: reason.trim(),
      }),
    onSuccess: (updated) => {
      toast.success(
        `Đã kiểm kê điều chỉnh ${updated.sku}: Tồn mới ${formatNumber(updated.onHandQty)} ${updated.unit}`,
      );
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  if (!part) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (parsedDelta === 0) {
      setFormError('Số lượng điều chỉnh (delta) phải khác 0.');
      return;
    }
    if (invalidInvariant) {
      setFormError(
        `Không thể giảm tồn xuống thấp hơn số lượng đang giữ chỗ (Reserved: ${formatNumber(part!.reservedQty)}).`,
      );
      return;
    }
    if (reason.trim().length < 5) {
      setFormError('Vui lòng nhập lý do kiểm kê tối thiểu 5 ký tự.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={Boolean(part)}
      onClose={onClose}
      title={`Kiểm kê & Điều chỉnh Tồn kho — ${part.sku}`}
      subtitle={`${part.name} (Admin Only · Ghi StockLedger + AuditLog)`}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="stock-adjust-form" loading={mutation.isPending}>
            <ShieldCheck className="w-4 h-4" />
            Xác nhận Điều chỉnh
          </Button>
        </>
      }
    >
      <form id="stock-adjust-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#E2E6EC] bg-slate-50 p-3">
            <div className="text-slate-500">OnHand hiện tại</div>
            <div className="font-mono-tech text-base font-bold text-slate-900 mt-0.5">
              {formatNumber(part.onHandQty)}
            </div>
          </div>
          <div className="rounded-xl border border-[#E2E6EC] bg-slate-50 p-3">
            <div className="text-slate-500">Đang giữ chỗ</div>
            <div className="font-mono-tech text-base font-bold text-amber-700 mt-0.5">
              {formatNumber(part.reservedQty)}
            </div>
          </div>
          <div className="rounded-xl border border-[#E2E6EC] bg-slate-50 p-3">
            <div className="text-slate-500">OnHand sau sửa</div>
            <div
              className={`font-mono-tech text-base font-bold mt-0.5 ${
                invalidInvariant ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {formatNumber(projectedOnHand)}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Chênh lệch kiểm kê (Delta: số dương để tăng, số âm để giảm)
          </label>
          <input
            type="number"
            step={1}
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Lý do kiểm kê bắt buộc <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ví dụ: Kiểm kê cuối tháng phát hiện thiếu/thừa 1 cái trên kệ..."
            className="w-full p-3 rounded-lg border border-[#E2E6EC] bg-white text-sm"
          />
        </div>
      </form>
    </Modal>
  );
}
