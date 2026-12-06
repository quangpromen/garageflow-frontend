import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '@/shared/api/problemDetails';
import type { CustomerDto, CustomerType } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { cleanOptionalString, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { canEditCreditTerms } from '../config/rbac';
import { createCustomer, updateCustomer } from './crmApi';

interface CustomerFormModalProps {
  open: boolean;
  editingCustomer: CustomerDto | null;
  onClose: () => void;
}

export function CustomerFormModal({ open, editingCustomer, onClose }: CustomerFormModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = user ? canEditCreditTerms(user.role) : false;
  const isEditing = Boolean(editingCustomer);

  const [code, setCode] = useState('');
  const [customerType, setCustomerType] = useState<CustomerType>('Individual');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [taxCode, setTaxCode] = useState('');
  const [creditLimit, setCreditLimit] = useState('0');
  const [paymentTermDays, setPaymentTermDays] = useState('0');
  const [notes, setNotes] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setFieldErrors({});
    if (editingCustomer) {
      setCode(editingCustomer.code);
      setCustomerType(editingCustomer.customerType);
      setFullName(editingCustomer.fullName);
      setPhone(editingCustomer.phone);
      setEmail(editingCustomer.email ?? '');
      setAddress(editingCustomer.address ?? '');
      setTaxCode(editingCustomer.taxCode ?? '');
      setCreditLimit(String(editingCustomer.creditLimit ?? 0));
      setPaymentTermDays(String(editingCustomer.paymentTermDays ?? 0));
      setNotes(editingCustomer.notes ?? '');
    } else {
      setCode('');
      setCustomerType('Individual');
      setFullName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setTaxCode('');
      setCreditLimit('0');
      setPaymentTermDays('0');
      setNotes('');
    }
  }, [open, editingCustomer]);

  const mutation = useMutation({
    mutationFn: async () => {
      const safeCreditLimit = isAdmin
        ? Math.max(0, Number(creditLimit) || 0)
        : editingCustomer?.creditLimit ?? 0;
      const safeTermDays = isAdmin
        ? Math.max(0, Math.trunc(Number(paymentTermDays) || 0))
        : editingCustomer?.paymentTermDays ?? 0;

      if (editingCustomer) {
        return updateCustomer(editingCustomer.id, {
          customerType,
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: cleanOptionalString(email),
          address: cleanOptionalString(address),
          taxCode: cleanOptionalString(taxCode),
          creditLimit: safeCreditLimit,
          paymentTermDays: safeTermDays,
          notes: cleanOptionalString(notes),
        });
      }

      return createCustomer({
        code: cleanOptionalString(code),
        customerType,
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: cleanOptionalString(email),
        address: cleanOptionalString(address),
        taxCode: cleanOptionalString(taxCode),
        creditLimit: safeCreditLimit,
        paymentTermDays: safeTermDays,
        notes: cleanOptionalString(notes),
      });
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Đã cập nhật khách hàng ${saved.fullName}`
          : `Đã tạo khách hàng mới ${saved.fullName}`,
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

    if (!fullName.trim()) {
      localErrors.fullName = ['Họ và tên / Tên đơn vị là bắt buộc.'];
    }
    if (!phone.trim()) {
      localErrors.phone = ['Số điện thoại là bắt buộc.'];
    }
    if (customerType === 'Corporate' && !taxCode.trim()) {
      localErrors.taxCode = ['Khách hàng Doanh nghiệp bắt buộc phải nhập Mã số thuế.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError('Vui lòng kiểm tra lại các trường thông tin bắt buộc.');
      return;
    }

    setFieldErrors({});
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Chỉnh sửa Khách hàng (${editingCustomer?.code})` : 'Thêm Khách hàng Mới'}
      subtitle="Phân loại Cá nhân / Doanh nghiệp / Bảo hiểm & thông tin công nợ"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="customer-form" loading={mutation.isPending}>
            {isEditing ? 'Lưu thay đổi' : 'Tạo khách hàng'}
          </Button>
        </>
      }
    >
      <form id="customer-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nhóm khách hàng <span className="text-red-500">*</span>
            </label>
            <select
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value as CustomerType)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            >
              <option value="Individual">Cá nhân (Individual)</option>
              <option value="Corporate">Doanh nghiệp (Corporate)</option>
              <option value="Insurance">Hãng bảo hiểm (Insurance)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã khách hàng {isEditing ? '(không đổi)' : '(tùy chọn)'}
            </label>
            <input
              type="text"
              value={code}
              disabled={isEditing}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Tự sinh nếu để trống (vd: KH-0016)"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Họ tên / Tên Công ty / Hãng bảo hiểm <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Công ty TNHH Vận tải Sao Việt"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.fullName?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.fullName[0]}</p>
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
              placeholder="0912345678"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.phone?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.phone[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contact@company.vn"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.email?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.email[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã số thuế{' '}
              {customerType === 'Corporate' && <span className="text-red-500">* (Bắt buộc)</span>}
            </label>
            <input
              type="text"
              value={taxCode}
              onChange={(e) => setTaxCode(e.target.value)}
              placeholder={
                customerType === 'Corporate' ? 'Bắt buộc nhập MST doanh nghiệp' : 'Không bắt buộc'
              }
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.taxCode?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.taxCode[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Địa chỉ</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        {/* Admin-Only CreditLimit & PaymentTermDays Control (SRS Section 2.2) */}
        <div className="rounded-xl border border-[#E2E6EC] bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Cấu hình Hạn mức Công nợ (AR)
            </span>
            {!isAdmin && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                <Lock className="w-3 h-3" />
                Chỉ Admin được chỉnh sửa
              </span>
            )}
          </div>

          {isAdmin ? (
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Hạn mức công nợ (VNĐ)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100000}
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Số ngày nợ cho phép
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={paymentTermDays}
                  onChange={(e) => setPaymentTermDays(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-white border border-[#E2E6EC] px-3 py-2.5 flex items-center justify-between">
                <span className="text-slate-500">Hạn mức công nợ:</span>
                <span className="font-mono-tech font-semibold text-slate-900">
                  {formatVnd(editingCustomer?.creditLimit ?? 0)}
                </span>
              </div>
              <div className="rounded-lg bg-white border border-[#E2E6EC] px-3 py-2.5 flex items-center justify-between">
                <span className="text-slate-500">Số ngày nợ cho phép:</span>
                <span className="font-mono-tech font-semibold text-slate-900">
                  {editingCustomer?.paymentTermDays ?? 0} ngày
                </span>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ghi chú</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Thông tin lưu ý khi tiếp nhận hoặc xuất hóa đơn..."
            className="w-full p-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          />
        </div>
      </form>
    </Modal>
  );
}
