import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type {
  AdminRoDetailDto,
  AdvisorRoDetailDto,
  SendQuoteResponseDto,
} from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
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
import { createSupplementalQuote } from './repairOrdersApi';

interface SupplementalQuoteModalProps {
  open: boolean;
  ro: AdminRoDetailDto | AdvisorRoDetailDto;
  onClose: () => void;
  onSentSuccess: (res: SendQuoteResponseDto) => void;
}

export function SupplementalQuoteModal({
  open,
  ro,
  onClose,
  onSentSuccess,
}: SupplementalQuoteModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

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
    setRows([createEmptyEditorRow('StockPart')]);
  }, [open]);

  const mutation = useMutation({
    mutationFn: () =>
      createSupplementalQuote(ro.id, {
        items: mapEditorRowsToInputs(rows),
      }),
    onSuccess: (res) => {
      toast.success(`Đã phát hành Báo giá Phát sinh v${res.revisionNumber} cho ${res.roNumber}`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
      onSentSuccess(res);
    },
    onError: (err) => {
      setFormError(getErrorMessage(err));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (rows.length === 0) {
      setFormError('Cần ít nhất 1 hạng mục phát sinh.');
      return;
    }
    for (const [idx, row] of rows.entries()) {
      if (!row.itemName.trim()) {
        setFormError(`Dòng #${idx + 1}: Vui lòng nhập tên hạng mục.`);
        return;
      }
      if (row.lineItemType === 'StockPart' && !row.partId) {
        setFormError(`Dòng #${idx + 1}: Phụ tùng kho bắt buộc chọn mã.`);
        return;
      }
      if (row.lineItemType === 'BuyInPart' && !row.supplierId) {
        setFormError(`Dòng #${idx + 1}: Mua ngoài bắt buộc chọn Nhà cung cấp.`);
        return;
      }
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Lập Báo giá Phát sinh (Supplemental Quote) — ${ro.roNumber}`}
      subtitle="Giữ nguyên trạng thái InProgress để thợ tiếp tục thi công v1 trong lúc chờ khách duyệt v2+"
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="supp-quote-form" loading={mutation.isPending}>
            Phát hành Báo giá Phát sinh & Sinh Magic Link
          </Button>
        </>
      }
    >
      <form id="supp-quote-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <QuoteLineItemEditor
          rows={rows}
          onChange={setRows}
          parts={partsQuery.data?.items ?? []}
          suppliers={suppliersQuery.data?.items ?? []}
          technicians={technicians}
          orderDiscountPercent={0}
          isAdvisorRole={user?.role === 'ServiceAdvisor'}
          hasAdminDiscountOverride={Boolean(ro.discountApprovedByAdminId)}
        />
      </form>
    </Modal>
  );
}
