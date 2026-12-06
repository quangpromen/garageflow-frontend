import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '@/shared/api/problemDetails';
import type { SupplierDto } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { cleanOptionalString } from '@/shared/utils/format';
import { createSupplier, updateSupplier } from './inventoryApi';

interface SupplierFormModalProps {
  open: boolean;
  editingSupplier: SupplierDto | null;
  onClose: () => void;
}

export function SupplierFormModal({
  open,
  editingSupplier,
  onClose,
}: SupplierFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(editingSupplier);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [taxCode, setTaxCode] = useState('');
  const [paymentTermDays, setPaymentTermDays] = useState('30');
  const [isActive, setIsActive] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setFieldErrors({});
    if (editingSupplier) {
      setCode(editingSupplier.code);
      setName(editingSupplier.name);
      setContactName(editingSupplier.contactName ?? '');
      setPhone(editingSupplier.phone);
      setTaxCode(editingSupplier.taxCode ?? '');
      setPaymentTermDays(String(editingSupplier.paymentTermDays ?? 30));
      setIsActive(editingSupplier.isActive);
    } else {
      setCode('');
      setName('');
      setContactName('');
      setPhone('');
      setTaxCode('');
      setPaymentTermDays('30');
      setIsActive(true);
    }
  }, [open, editingSupplier]);

  const mutation = useMutation({
    mutationFn: async () => {
      const common = {
        name: name.trim(),
        contactName: cleanOptionalString(contactName),
        phone: phone.trim(),
        taxCode: cleanOptionalString(taxCode),
        paymentTermDays: Math.max(0, Math.trunc(Number(paymentTermDays) || 0)),
      };

      if (editingSupplier) {
        return updateSupplier(editingSupplier.id, {
          ...common,
          isActive,
        });
      }

      return createSupplier({
        code: cleanOptionalString(code),
        ...common,
      });
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Đã cập nhật nhà cung cấp ${saved.name}`
          : `Đã thêm nhà cung cấp ${saved.name}`,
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

    if (!name.trim()) {
      localErrors.name = ['Tên nhà cung cấp là bắt buộc.'];
    }
    if (!phone.trim()) {
      localErrors.phone = ['Số điện thoại là bắt buộc.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError('Vui lòng kiểm tra lại các trường bắt buộc.');
      return;
    }

    setFieldErrors({});
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isEditing
          ? `Cập nhật Nhà cung cấp (${editingSupplier?.code})`
          : 'Thêm Nhà cung cấp Mới'
      }
      subtitle="Quản lý đối tác cung ứng phụ tùng & thời hạn thanh toán công nợ (AP)"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="supplier-form" loading={mutation.isPending}>
            {isEditing ? 'Lưu thay đổi' : 'Thêm nhà cung cấp'}
          </Button>
        </>
      }
    >
      <form id="supplier-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã NCC {isEditing ? '(không đổi)' : '(tùy chọn)'}
            </label>
            <input
              type="text"
              value={code}
              disabled={isEditing}
              onChange={(e) => setCode(e.target.value)}
              placeholder="NCC-06"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech uppercase disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Thời hạn nợ (ngày)
            </label>
            <input
              type="number"
              min={0}
              value={paymentTermDays}
              onChange={(e) => setPaymentTermDays(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên Nhà cung cấp <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Công ty Phụ tùng Ô tô..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.name?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Số điện thoại <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0243777111"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.phone?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.phone[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Người liên hệ
            </label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã số thuế
            </label>
            <input
              type="text"
              value={taxCode}
              onChange={(e) => setTaxCode(e.target.value)}
              placeholder="0102345678"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        {isEditing && (
          <label className="flex items-center gap-2.5 pt-1 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#EA580C] rounded"
            />
            <span>Đang hợp tác cung ứng</span>
          </label>
        )}
      </form>
    </Modal>
  );
}
