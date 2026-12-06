import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '@/shared/api/problemDetails';
import type { BayStatus, BayType, ServiceBayDto } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { createServiceBay, updateServiceBay } from './workshopApi';

interface ServiceBayFormModalProps {
  open: boolean;
  editingBay: ServiceBayDto | null;
  onClose: () => void;
}

export function ServiceBayFormModal({ open, editingBay, onClose }: ServiceBayFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(editingBay);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [bayType, setBayType] = useState<BayType>('GeneralRepair');
  const [status, setStatus] = useState<BayStatus>('Available');
  const [sortOrder, setSortOrder] = useState('1');

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setFieldErrors({});
    if (editingBay) {
      setCode(editingBay.code);
      setName(editingBay.name);
      setBayType(editingBay.bayType);
      setStatus(editingBay.status);
      setSortOrder(String(editingBay.sortOrder));
    } else {
      setCode('');
      setName('');
      setBayType('GeneralRepair');
      setStatus('Available');
      setSortOrder('7');
    }
  }, [open, editingBay]);

  const mutation = useMutation({
    mutationFn: async () => {
      const orderNum = Math.max(0, Math.trunc(Number(sortOrder) || 0));
      if (editingBay) {
        return updateServiceBay(editingBay.id, {
          name: name.trim(),
          bayType,
          status,
          sortOrder: orderNum,
        });
      }
      return createServiceBay({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        bayType,
        sortOrder: orderNum,
      });
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Đã cập nhật ${saved.code} (${saved.name})`
          : `Đã thêm cầu nâng ${saved.code}`,
      );
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => {
      setFormError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const localErrors: Record<string, string[]> = {};

    if (!isEditing && !code.trim()) {
      localErrors.code = ['Mã cầu nâng là bắt buộc.'];
    }
    if (!name.trim()) {
      localErrors.name = ['Tên cầu nâng là bắt buộc.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError('Vui lòng nhập đầy đủ thông tin bắt buộc.');
      return;
    }

    setFieldErrors({});
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Cấu hình Cầu nâng (${editingBay?.code})` : 'Thêm Cầu nâng Mới'}
      subtitle="Quản lý loại khoang sửa chữa và trạng thái sẵn sàng của xưởng"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="bay-form" loading={mutation.isPending}>
            {isEditing ? 'Lưu cấu hình' : 'Tạo cầu nâng'}
          </Button>
        </>
      }
    >
      <form id="bay-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã cầu nâng {!isEditing && <span className="text-red-500">*</span>}
            </label>
            <input
              type="text"
              value={code}
              disabled={isEditing}
              onChange={(e) => setCode(e.target.value)}
              placeholder="BAY-07"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech uppercase disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.code?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.code[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Thứ tự hiển thị
            </label>
            <input
              type="number"
              min={1}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên cầu nâng / Khoang sửa chữa <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cầu nâng 7 - Bảo dưỡng nhanh"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.name?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Loại khoang (BayType)
            </label>
            <select
              value={bayType}
              onChange={(e) => setBayType(e.target.value as BayType)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            >
              <option value="QuickService">Bảo dưỡng nhanh (QuickService)</option>
              <option value="GeneralRepair">Sửa chữa chung (GeneralRepair)</option>
              <option value="Alignment">Cân chỉnh thước lái (Alignment)</option>
              <option value="BodyPaint">Đồng sơn (BodyPaint)</option>
            </select>
          </div>

          {isEditing && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trạng thái cầu nâng
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BayStatus)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
              >
                <option value="Available">Đang rảnh (Available)</option>
                <option value="Occupied">Đang có xe (Occupied)</option>
                <option value="OutOfService">Bảo trì / Ngưng (OutOfService)</option>
              </select>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
