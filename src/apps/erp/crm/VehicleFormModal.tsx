import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '@/shared/api/problemDetails';
import type { VehicleDto } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { cleanOptionalString } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { createVehicle, getCustomers, updateVehicle } from './crmApi';

interface VehicleFormModalProps {
  open: boolean;
  editingVehicle: VehicleDto | null;
  onClose: () => void;
}

export function VehicleFormModal({ open, editingVehicle, onClose }: VehicleFormModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isEditing = Boolean(editingVehicle);

  const [customerId, setCustomerId] = useState('');
  const [displayPlate, setDisplayPlate] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [modelYear, setModelYear] = useState('');
  const [color, setColor] = useState('');
  const [latestOdo, setLatestOdo] = useState('0');
  const [vin, setVin] = useState('');
  const [engineNumber, setEngineNumber] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const customersQuery = useQuery({
    queryKey: ['erp', user?.role, 'customers-select'],
    queryFn: () => getCustomers({ page: 1, pageSize: 100 }),
    enabled: open,
  });

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setFieldErrors({});
    if (editingVehicle) {
      setCustomerId(editingVehicle.customerId);
      setDisplayPlate(editingVehicle.displayPlate);
      setBrand(editingVehicle.brand);
      setModel(editingVehicle.model);
      setModelYear(editingVehicle.modelYear ? String(editingVehicle.modelYear) : '');
      setColor(editingVehicle.color ?? '');
      setLatestOdo(String(editingVehicle.latestOdo ?? 0));
      setVin(editingVehicle.vin ?? '');
      setEngineNumber(editingVehicle.engineNumber ?? '');
    } else {
      setCustomerId('');
      setDisplayPlate('');
      setBrand('');
      setModel('');
      setModelYear('');
      setColor('');
      setLatestOdo('0');
      setVin('');
      setEngineNumber('');
    }
  }, [open, editingVehicle]);

  const mutation = useMutation({
    mutationFn: async () => {
      const parsedYear = modelYear.trim() ? Number(modelYear) : null;
      const parsedOdo = Math.max(0, Math.trunc(Number(latestOdo) || 0));

      const payload = {
        customerId,
        displayPlate: displayPlate.trim().toUpperCase(),
        brand: brand.trim(),
        model: model.trim(),
        latestOdo: parsedOdo,
        vin: cleanOptionalString(vin)?.toUpperCase() ?? null,
        modelYear: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null,
        color: cleanOptionalString(color),
        engineNumber: cleanOptionalString(engineNumber),
      };

      if (editingVehicle) {
        return updateVehicle(editingVehicle.id, payload);
      }
      return createVehicle(payload);
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Đã cập nhật xe ${saved.displayPlate}`
          : `Đã thêm hồ sơ xe ${saved.displayPlate}`,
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

    if (!customerId) {
      localErrors.customerId = ['Vui lòng chọn chủ sở hữu xe.'];
    }
    if (!displayPlate.trim()) {
      localErrors.displayPlate = ['Biển số xe là bắt buộc.'];
    }
    if (!brand.trim()) {
      localErrors.brand = ['Hãng xe là bắt buộc.'];
    }
    if (!model.trim()) {
      localErrors.model = ['Dòng xe là bắt buộc.'];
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
      title={isEditing ? `Cập nhật Hồ sơ Xe (${editingVehicle?.displayPlate})` : 'Thêm Hồ sơ Xe Mới'}
      subtitle="Biển số tự động chuẩn hóa định dạng & kiểm tra trùng số khung VIN"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="vehicle-form" loading={mutation.isPending}>
            {isEditing ? 'Lưu thay đổi' : 'Thêm hồ sơ xe'}
          </Button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chủ sở hữu xe <span className="text-red-500">*</span>
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            >
              <option value="">-- Chọn khách hàng chủ xe --</option>
              {(customersQuery.data?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} — {c.phone} ({c.code})
                </option>
              ))}
            </select>
            {fieldErrors.customerId?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.customerId[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Biển số hiển thị <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={displayPlate}
              onChange={(e) => setDisplayPlate(e.target.value)}
              placeholder="30K-568.99"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech uppercase focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.displayPlate?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.displayPlate[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chỉ số ODO hiện tại (km) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min={0}
              value={latestOdo}
              onChange={(e) => setLatestOdo(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.latestOdo?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.latestOdo[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Hãng xe <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Toyota, Mazda, VinFast..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.brand?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.brand[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Dòng xe <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Camry 2.5Q, CX-5 Premium..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.model?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.model[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Năm sản xuất
            </label>
            <input
              type="number"
              min={1980}
              max={2030}
              value={modelYear}
              onChange={(e) => setModelYear(e.target.value)}
              placeholder="2023"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Màu sơn</label>
            <input
              type="text"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              placeholder="Đen, Trắng, Xanh dương..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Số khung (VIN)
            </label>
            <input
              type="text"
              value={vin}
              onChange={(e) => setVin(e.target.value)}
              placeholder="17 ký tự (không bắt buộc)"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech uppercase focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.vin?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.vin[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Số máy</label>
            <input
              type="text"
              value={engineNumber}
              onChange={(e) => setEngineNumber(e.target.value)}
              placeholder="2AR-F123456"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech uppercase focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
