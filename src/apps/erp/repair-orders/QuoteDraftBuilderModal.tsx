import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { AdminRoDetailDto, AdvisorRoDetailDto } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { cleanOptionalString } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { getParts, getSuppliers } from '../inventory/inventoryApi';
import { getMyTasks } from '../workshop/workshopApi';
import {
  QuoteLineItemEditor,
  createEmptyEditorRow,
  mapEditorRowsToInputs,
  type QuoteEditorRow,
  type TechnicianOption,
} from './QuoteLineItemEditor';
import { saveQuoteDraft } from './repairOrdersApi';

interface QuoteDraftBuilderModalProps {
  open: boolean;
  ro: AdminRoDetailDto | AdvisorRoDetailDto;
  onClose: () => void;
}

export function QuoteDraftBuilderModal({ open, ro, onClose }: QuoteDraftBuilderModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [diagnosticSummary, setDiagnosticSummary] = useState('');
  const [orderDiscountPercent, setOrderDiscountPercent] = useState('0');
  const [rows, setRows] = useState<QuoteEditorRow[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  const partsQuery = useQuery({
    queryKey: ['erp', user?.role, 'parts-quote-select'],
    queryFn: () => getParts({ isActive: true, page: 1, pageSize: 100 }),
    enabled: open,
  });

  const suppliersQuery = useQuery({
    queryKey: ['erp', user?.role, 'suppliers-quote-select'],
    queryFn: () => getSuppliers({ isActive: true, page: 1, pageSize: 100 }),
    enabled: open,
  });

  const adminTasksQuery = useQuery({
    queryKey: ['erp', user?.role, 'tech-roster-from-tasks'],
    queryFn: getMyTasks,
    enabled: open && user?.role === 'Admin',
  });

  const technicians: TechnicianOption[] = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of ro.lineItems) {
      if (item.technicianId && item.technicianName) {
        map.set(item.technicianId, item.technicianName);
      }
    }
    for (const t of adminTasksQuery.data ?? []) {
      if (t.technicianId && t.technicianName) {
        map.set(t.technicianId, t.technicianName);
      }
    }
    return [...map.entries()].map(([id, fullName]) => ({ id, fullName }));
  }, [ro.lineItems, adminTasksQuery.data]);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setDiagnosticSummary(ro.diagnosticSummary ?? '');
    setOrderDiscountPercent(String(ro.orderDiscountPercent ?? 0));

    if (ro.lineItems.length > 0) {
      setRows(
        ro.lineItems.map((item) => ({
          localId: item.id,
          lineItemType: item.lineItemType,
          dviRiskLevel: item.dviRiskLevel,
          isMandatory: item.isMandatory,
          isWarrantyRework: item.isWarrantyRework,
          partId: item.partId ?? '',
          supplierId: item.supplierId ?? '',
          technicianId: item.technicianId ?? '',
          itemCode: item.itemCode,
          itemName: item.itemName,
          dviFindingNote: item.dviFindingNote ?? '',
          unit: item.unit,
          quantity: String(item.quantity),
          estimatedUnitCost:
            'estimatedUnitCost' in item ? String(item.estimatedUnitCost) : '',
          unitPrice: String(item.unitPriceSnapshot),
          discountPercent: String(item.discountPercent),
          vatRate: String(item.vatRate),
          commissionPercent:
            'commissionPercentSnapshot' in item ? String(item.commissionPercentSnapshot) : '12',
          warrantyMonths: String(item.warrantyMonths),
          warrantyKm: String(item.warrantyKm),
        })),
      );
    } else {
      setRows([createEmptyEditorRow('StockPart'), createEmptyEditorRow('Labor')]);
    }
  }, [open, ro]);

  const mutation = useMutation({
    mutationFn: () =>
      saveQuoteDraft(ro.id, {
        diagnosticSummary: cleanOptionalString(diagnosticSummary),
        orderDiscountPercent: Math.min(100, Math.max(0, Number(orderDiscountPercent) || 0)),
        items: mapEditorRowsToInputs(rows),
      }),
    onSuccess: () => {
      toast.success(`Đã lưu nháp báo giá cho ${ro.roNumber}`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => {
      setFormError(getErrorMessage(err));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (rows.length === 0) {
      setFormError('Báo giá cần ít nhất 1 hạng mục.');
      return;
    }
    for (const [idx, row] of rows.entries()) {
      if (!row.itemName.trim()) {
        setFormError(`Dòng #${idx + 1}: Vui lòng nhập tên hạng mục.`);
        return;
      }
      if (row.lineItemType === 'StockPart' && !row.partId) {
        setFormError(`Dòng #${idx + 1}: Phụ tùng kho bắt buộc phải chọn mã phụ tùng.`);
        return;
      }
      if (row.lineItemType === 'BuyInPart' && !row.supplierId) {
        setFormError(`Dòng #${idx + 1}: Hàng mua ngoài bắt buộc phải chọn Nhà cung cấp.`);
        return;
      }
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Soạn Báo giá Nháp — ${ro.roNumber} (${ro.displayPlate})`}
      subtitle="Hỗ trợ StockPart, BuyInPart & Labor · Làm tròn VNĐ & VAT đa thuế suất"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Đóng
          </Button>
          <Button type="submit" form="quote-draft-form" loading={mutation.isPending}>
            Lưu nháp báo giá
          </Button>
        </>
      }
    >
      <form id="quote-draft-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-12 gap-4">
          <div className="sm:col-span-9">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kết luận chẩn đoán kỹ thuật (Diagnostic Summary)
            </label>
            <input
              type="text"
              value={diagnosticSummary}
              onChange={(e) => setDiagnosticSummary(e.target.value)}
              placeholder="Ví dụ: Má phanh mòn sát giới hạn an toàn, cần thay thế kèm láng đĩa..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chiết khấu toàn đơn (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={orderDiscountPercent}
              onChange={(e) => setOrderDiscountPercent(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        <QuoteLineItemEditor
          rows={rows}
          onChange={setRows}
          parts={partsQuery.data?.items ?? []}
          suppliers={suppliersQuery.data?.items ?? []}
          technicians={technicians}
          orderDiscountPercent={Number(orderDiscountPercent) || 0}
          isAdvisorRole={user?.role === 'ServiceAdvisor'}
          hasAdminDiscountOverride={Boolean(ro.discountApprovedByAdminId)}
        />
      </form>
    </Modal>
  );
}
