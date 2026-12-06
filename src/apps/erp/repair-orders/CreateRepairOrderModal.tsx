import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Fuel } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage, getFieldErrors } from '@/shared/api/problemDetails';
import { Button, Modal } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { cleanOptionalString, formatOdo } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { getVehicles } from '../crm/crmApi';
import { createRepairOrder } from './repairOrdersApi';

interface CreateRepairOrderModalProps {
  open: boolean;
  onClose: () => void;
}

const FUEL_LEVELS = [0, 25, 50, 75, 100];

export function CreateRepairOrderModal({ open, onClose }: CreateRepairOrderModalProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'Admin';

  const [vehicleId, setVehicleId] = useState('');
  const [intakeOdo, setIntakeOdo] = useState('0');
  const [fuelLevelPercent, setFuelLevelPercent] = useState(50);
  const [customerSymptoms, setCustomerSymptoms] = useState('');
  const [exteriorConditionNote, setExteriorConditionNote] = useState('');
  const [personalBelongingsNote, setPersonalBelongingsNote] = useState('');
  const [isMeterResetOverride, setIsMeterResetOverride] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const vehiclesQuery = useQuery({
    queryKey: ['erp', user?.role, 'vehicles-intake-select'],
    queryFn: () => getVehicles({ page: 1, pageSize: 100 }),
    enabled: open,
  });

  const vehicles = vehiclesQuery.data?.items ?? [];
  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) ?? null,
    [vehicles, vehicleId],
  );

  const parsedOdo = Math.max(0, Math.trunc(Number(intakeOdo) || 0));
  const odoLowerThanPrevious =
    Boolean(selectedVehicle) && parsedOdo < (selectedVehicle?.latestOdo ?? 0);

  useEffect(() => {
    if (!open) return;
    setVehicleId('');
    setIntakeOdo('0');
    setFuelLevelPercent(50);
    setCustomerSymptoms('');
    setExteriorConditionNote('');
    setPersonalBelongingsNote('');
    setIsMeterResetOverride(false);
    setFormError(null);
    setFieldErrors({});
  }, [open]);

  function handleSelectVehicle(nextId: string) {
    setVehicleId(nextId);
    const v = vehicles.find((item) => item.id === nextId);
    if (v) {
      setIntakeOdo(String(v.latestOdo));
      setIsMeterResetOverride(false);
    }
  }

  const mutation = useMutation({
    mutationFn: () =>
      createRepairOrder({
        vehicleId,
        intakeOdo: parsedOdo,
        fuelLevelPercent,
        customerSymptoms: customerSymptoms.trim(),
        exteriorConditionNote: cleanOptionalString(exteriorConditionNote),
        personalBelongingsNote: cleanOptionalString(personalBelongingsNote),
        isMeterResetOverride: isAdmin && odoLowerThanPrevious ? isMeterResetOverride : false,
      }),
    onSuccess: (created) => {
      toast.success(`Đã tiếp nhận xe ${created.roNumber} (${created.displayPlate})`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
      navigate(`/app/repair-orders/${created.id}`);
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

    if (!vehicleId) {
      localErrors.vehicleId = ['Vui lòng chọn xe cần tiếp nhận.'];
    }
    if (!customerSymptoms.trim()) {
      localErrors.customerSymptoms = ['Vui lòng nhập triệu chứng / yêu cầu của khách hàng.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError('Vui lòng điền đầy đủ thông tin tiếp nhận xe.');
      return;
    }

    setFieldErrors({});
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tiếp nhận Xe vào Xưởng (Tạo RO Mới)"
      subtitle="Ghi nhận ODO đầu vào, mức nhiên liệu, tình trạng ngoại thất & triệu chứng khách báo"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="create-ro-form" loading={mutation.isPending}>
            Tiếp nhận & Mở hồ sơ RO
          </Button>
        </>
      }
    >
      <form id="create-ro-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Chọn Xe & Chủ sở hữu <span className="text-red-500">*</span>
          </label>
          <select
            value={vehicleId}
            onChange={(e) => handleSelectVehicle(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          >
            <option value="">-- Chọn xe từ danh mục hồ sơ --</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.displayPlate} · {v.brand} {v.model} ({v.customerName} — ODO{' '}
                {formatOdo(v.latestOdo)})
              </option>
            ))}
          </select>
          {fieldErrors.vehicleId?.[0] && (
            <p className="text-[11px] text-red-600 mt-1">{fieldErrors.vehicleId[0]}</p>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Chỉ số ODO tiếp nhận (km) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min={0}
              value={intakeOdo}
              onChange={(e) => setIntakeOdo(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm font-mono-tech focus:outline-none focus:border-[#EA580C]"
            />
            {selectedVehicle && (
              <p className="text-[11px] text-slate-500 mt-1">
                ODO ghi nhận lần trước:{' '}
                <strong className="font-mono-tech">{formatOdo(selectedVehicle.latestOdo)}</strong>
              </p>
            )}
            {fieldErrors.intakeOdo?.[0] && (
              <p className="text-[11px] text-red-600 mt-1">{fieldErrors.intakeOdo[0]}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Fuel className="w-3.5 h-3.5 text-[#EA580C]" />
              Mức nhiên liệu khi nhận xe
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {FUEL_LEVELS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setFuelLevelPercent(pct)}
                  className={cn(
                    'h-10 rounded-lg border font-mono-tech text-xs font-bold transition-all cursor-pointer',
                    fuelLevelPercent === pct
                      ? 'bg-[#0F141B] text-white border-[#0F141B] shadow-xs'
                      : 'bg-white text-slate-700 border-[#E2E6EC] hover:bg-slate-50',
                  )}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {odoLowerThanPrevious && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                ODO tiếp nhận ({formatOdo(parsedOdo)}) nhỏ hơn ODO gần nhất (
                {formatOdo(selectedVehicle?.latestOdo)})
              </span>
            </div>
            {isAdmin ? (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMeterResetOverride}
                  onChange={(e) => setIsMeterResetOverride(e.target.checked)}
                  className="h-4 w-4 accent-[#EA580C] rounded"
                />
                <span>Xác nhận ngoại lệ (thay đồng hồ ODO / tua lại hợp lệ — quyền Admin)</span>
              </label>
            ) : (
              <p className="text-amber-800">
                Chỉ <strong>Admin</strong> được phép bật cờ xác nhận đồng hồ ODO thấp hơn kỳ trước.
              </p>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Triệu chứng & Yêu cầu của khách hàng <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={3}
            value={customerSymptoms}
            onChange={(e) => setCustomerSymptoms(e.target.value)}
            placeholder="Ví dụ: Phanh kêu rít khi rà phanh tốc độ thấp, bảo dưỡng định kỳ 50.000 km..."
            className="w-full p-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          />
          {fieldErrors.customerSymptoms?.[0] && (
            <p className="text-[11px] text-red-600 mt-1">{fieldErrors.customerSymptoms[0]}</p>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Ghi chú trầy xước ngoại thất
            </label>
            <input
              type="text"
              value={exteriorConditionNote}
              onChange={(e) => setExteriorConditionNote(e.target.value)}
              placeholder="Cản trước xước dăm bên phải..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Tài sản khách để lại trên xe
            </label>
            <input
              type="text"
              value={personalBelongingsNote}
              onChange={(e) => setPersonalBelongingsNote(e.target.value)}
              placeholder="Camera hành trình, 1 ô dù..."
              className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
