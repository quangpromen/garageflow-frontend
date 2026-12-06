import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '@/shared/api/problemDetails';
import type { PartCatalogItemDto } from '@/shared/types/api';
import { Button, Modal } from '@/shared/ui';
import { cleanOptionalString } from '@/shared/utils/format';
import { createPart, updatePart } from './inventoryApi';

const DEFAULT_CATEGORIES = [
  'Dầu nhớt',
  'Lọc & Bảo dưỡng',
  'Hệ thống Phanh',
  'Hệ thống Treo & Gầm',
  'Động cơ & Truyền động',
  'Điều hòa & Làm mát',
  'Điện & Ắc quy',
  'Hệ thống Đánh lửa',
  'Dung dịch',
  'Ngoại thất & Đèn',
];

interface PartFormModalProps {
  open: boolean;
  editingPart: PartCatalogItemDto | null;
  onClose: () => void;
}

export function PartFormModal({ open, editingPart, onClose }: PartFormModalProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(editingPart);

  const [sku, setSku] = useState('');
  const [oemCode, setOemCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [unit, setUnit] = useState('Cái');
  const [shelfLocation, setShelfLocation] = useState('');
  const [defaultSellPrice, setDefaultSellPrice] = useState('0');
  const [defaultVatRate, setDefaultVatRate] = useState('10');
  const [minStock, setMinStock] = useState('2');
  const [defaultWarrantyMonths, setDefaultWarrantyMonths] = useState('6');
  const [defaultWarrantyKm, setDefaultWarrantyKm] = useState('10000');
  const [isActive, setIsActive] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setFieldErrors({});
    if (editingPart) {
      setSku(editingPart.sku);
      setOemCode(editingPart.oemCode ?? '');
      setName(editingPart.name);
      setCategory(editingPart.category);
      setUnit(editingPart.unit);
      setShelfLocation(editingPart.shelfLocation ?? '');
      setDefaultSellPrice(String(editingPart.defaultSellPrice));
      setDefaultVatRate(String(editingPart.defaultVatRate));
      setMinStock(String(editingPart.minStock));
      setDefaultWarrantyMonths(String(editingPart.defaultWarrantyMonths));
      setDefaultWarrantyKm(String(editingPart.defaultWarrantyKm));
      setIsActive(editingPart.isActive);
    } else {
      setSku('');
      setOemCode('');
      setName('');
      setCategory(DEFAULT_CATEGORIES[0]);
      setUnit('Cái');
      setShelfLocation('');
      setDefaultSellPrice('0');
      setDefaultVatRate('10');
      setMinStock('2');
      setDefaultWarrantyMonths('6');
      setDefaultWarrantyKm('10000');
      setIsActive(true);
    }
  }, [open, editingPart]);

  const mutation = useMutation({
    mutationFn: async () => {
      const common = {
        oemCode: cleanOptionalString(oemCode),
        name: name.trim(),
        category: category.trim(),
        unit: unit.trim(),
        shelfLocation: cleanOptionalString(shelfLocation)?.toUpperCase() ?? null,
        defaultSellPrice: Math.max(0, Number(defaultSellPrice) || 0),
        defaultVatRate: Number(defaultVatRate) || 0,
        minStock: Math.max(0, Number(minStock) || 0),
        defaultWarrantyMonths: Math.max(0, Math.trunc(Number(defaultWarrantyMonths) || 0)),
        defaultWarrantyKm: Math.max(0, Math.trunc(Number(defaultWarrantyKm) || 0)),
      };

      if (editingPart) {
        return updatePart(editingPart.id, {
          ...common,
          isActive,
        });
      }

      return createPart({
        sku: sku.trim().toUpperCase(),
        ...common,
      });
    },
    onSuccess: (saved) => {
      toast.success(
        isEditing
          ? `Đã cập nhật phụ tùng ${saved.sku}`
          : `Đã thêm mã phụ tùng mới ${saved.sku}`,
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

    if (!isEditing && !sku.trim()) {
      localErrors.sku = ['Mã SKU là bắt buộc.'];
    }
    if (!name.trim()) {
      localErrors.name = ['Tên phụ tùng là bắt buộc.'];
    }
    if (!category.trim()) {
      localErrors.category = ['Danh mục là bắt buộc.'];
    }
    if (!unit.trim()) {
      localErrors.unit = ['Đơn vị tính là bắt buộc.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError('Vui lòng điền đầy đủ các trường bắt buộc.');
      return;
    }

    setFieldErrors({});
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? `Cập nhật Phụ tùng (${editingPart?.sku})` : 'Thêm Mã Phụ tùng Mới'}
      subtitle="Giá vốn WAC chỉ được cập nhật tự động qua Phiếu Nhập kho NCC (AI-RULE-03)"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="part-form" loading={mutation.isPending}>
            {isEditing ? 'Lưu thay đổi' : 'Tạo phụ tùng'}
          </Button>
        </>
      }
    >
      <form id="part-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã SKU {!isEditing && <span className="text-red-500">*</span>}
            </label>
            <input
              type="text"
              value={sku}
              disabled={isEditing}
              onChange={(e) => setSku(e.target.value)}
              placeholder="PT-OIL-5W30"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech uppercase disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.sku?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.sku[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mã OEM (Hãng)
            </label>
            <input
              type="text"
              value={oemCode}
              onChange={(e) => setOemCode(e.target.value)}
              placeholder="447150-5630"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tên phụ tùng <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Lọc nhớt động cơ Toyota Camry chính hãng"
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            {fieldErrors.name?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.name[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Danh mục <span className="text-red-500">*</span>
            </label>
            <input
              list="part-categories-list"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
            <datalist id="part-categories-list">
              {DEFAULT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
            {fieldErrors.category?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.category[0]}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Đơn vị tính <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Cái, Bộ, Can..."
                className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Vị trí kệ
              </label>
              <input
                type="text"
                value={shelfLocation}
                onChange={(e) => setShelfLocation(e.target.value)}
                placeholder="KỆ A1-01"
                className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech uppercase focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Giá bán niêm yết (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={defaultSellPrice}
              onChange={(e) => setDefaultSellPrice(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Thuế VAT (%)
              </label>
              <select
                value={defaultVatRate}
                onChange={(e) => setDefaultVatRate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
              >
                <option value="0">0%</option>
                <option value="8">8%</option>
                <option value="10">10%</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tồn tối thiểu
              </label>
              <input
                type="number"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bảo hành mặc định (tháng)
            </label>
            <input
              type="number"
              min={0}
              value={defaultWarrantyMonths}
              onChange={(e) => setDefaultWarrantyMonths(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bảo hành mặc định (km)
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={defaultWarrantyKm}
              onChange={(e) => setDefaultWarrantyKm(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>

        {isEditing && (
          <label className="flex items-center gap-2.5 pt-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#EA580C] rounded"
            />
            <span>Đang kinh doanh (Hiển thị khi lập báo giá RO)</span>
          </label>
        )}
      </form>
    </Modal>
  );
}
