import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Building2,
  CalendarClock,
  Car,
  Gauge,
  History,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { CustomerType } from '@/shared/types/api';
import { Badge, Button, EmptyState, LicensePlateBadge } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDate, formatDateTime, formatNumber, formatOdo, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { lookupVehicleByPlate } from './crmApi';

const SAMPLE_PLATES = [
  { plate: '30K-568.99', hint: 'Camry 2.5Q · 3 BH hiệu lực' },
  { plate: '30H-901.55', hint: 'VinFast VF 8 · 3 BH hiệu lực' },
  { plate: '30F-512.08', hint: 'Tucson Diesel · 3 BH hiệu lực' },
  { plate: '29C-774.20', hint: 'Everest · Doanh nghiệp' },
  { plate: '51H-339.88', hint: 'Mercedes C300 · Đang sửa' },
];

const CUSTOMER_TYPE_LABEL: Record<CustomerType, { label: string; tone: 'neutral' | 'sky' | 'orange' }> = {
  Individual: { label: 'Cá nhân', tone: 'neutral' },
  Corporate: { label: 'Doanh nghiệp', tone: 'sky' },
  Insurance: { label: 'Hãng bảo hiểm', tone: 'orange' },
};

export function QuickPlateLookupPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlPlate = searchParams.get('plate') ?? '';
  const [inputPlate, setInputPlate] = useState(urlPlate || '30K-568.99');
  const [activePlate, setActivePlate] = useState(urlPlate || '30K-568.99');

  useEffect(() => {
    if (urlPlate) {
      setInputPlate(urlPlate);
      setActivePlate(urlPlate);
    }
  }, [urlPlate]);

  const lookupQuery = useQuery({
    queryKey: ['erp', user?.role, 'vehicle-lookup', activePlate.trim().toUpperCase()],
    queryFn: () => lookupVehicleByPlate(activePlate),
    enabled: activePlate.trim().length > 0,
    retry: false,
  });

  function triggerLookup(plateValue: string) {
    const cleaned = plateValue.trim();
    if (!cleaned) return;
    setInputPlate(cleaned);
    setActivePlate(cleaned);
    setSearchParams({ plate: cleaned }, { replace: true });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    triggerLookup(inputPlate);
  }

  const data = lookupQuery.data;

  return (
    <div className="space-y-6">
      {/* Hero Quick Plate Search Console */}
      <section className="rounded-2xl bg-[#0F141B] text-white border border-slate-800 p-6 sm:p-8 relative overflow-hidden shadow-sm">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative z-10 max-w-4xl">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-orange-400">
            <Search className="w-3.5 h-3.5" />
            Tiếp nhận & Tra cứu Tức thì 1 Chạm
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold mt-1.5">
            Nhập biển số xe (có dấu hoặc viết liền đều nhận)
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputPlate}
                onChange={(e) => setInputPlate(e.target.value)}
                placeholder="Ví dụ: 30k56899 hoặc 30K-568.99"
                aria-label="Biển số xe cần tra cứu"
                className="w-full h-14 pl-12 pr-4 rounded-xl bg-white text-[#0F141B] font-mono-tech text-xl font-bold uppercase tracking-wider placeholder:text-slate-400 placeholder:font-sans placeholder:text-sm placeholder:normal-case placeholder:font-normal focus:outline-none focus:ring-4 focus:ring-[#EA580C]/40"
              />
            </div>
            <Button type="submit" size="lg" className="h-14 px-7 text-base font-semibold shrink-0">
              Tra cứu ngay
            </Button>
          </form>

          {/* 1-Click Sample Plate Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">Biển số mẫu:</span>
            {SAMPLE_PLATES.map((sample) => {
              const isSelected =
                activePlate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() ===
                sample.plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
              return (
                <button
                  key={sample.plate}
                  type="button"
                  onClick={() => triggerLookup(sample.plate)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs border transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-[#EA580C] text-white border-[#EA580C]'
                      : 'bg-white/8 text-slate-200 border-white/15 hover:bg-white/15',
                  )}
                >
                  <span className="font-mono-tech font-bold">{sample.plate}</span>
                  <span className={cn('text-[11px]', isSelected ? 'text-orange-100' : 'text-slate-400')}>
                    {sample.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Loading State */}
      {lookupQuery.isFetching && !data && (
        <div className="rounded-2xl bg-white border border-[#E2E6EC] p-8 flex items-center justify-center gap-3">
          <span className="h-5 w-5 rounded-full border-2 border-[#EA580C] border-t-transparent animate-spin" />
          <span className="text-sm font-medium text-slate-600">
            Đang tra cứu hồ sơ xe & lịch sử bảo hành...
          </span>
        </div>
      )}

      {/* Error / 404 Not Found State */}
      {lookupQuery.isError && (
        <div className="rounded-2xl bg-white border border-[#E2E6EC] p-6">
          <EmptyState
            icon={<AlertTriangle className="w-6 h-6 text-amber-600" />}
            title={`Không tìm thấy xe "${activePlate}"`}
            description={getErrorMessage(lookupQuery.error)}
            action={
              <Link to="/app/vehicles">
                <Button variant="secondary">Đến Quản lý Hồ sơ Xe để thêm mới</Button>
              </Link>
            }
          />
        </div>
      )}

      {/* Lookup Results */}
      {data && (
        <div className="space-y-6">
          {/* Active Warranty Alert Banner */}
          {data.hasActiveWarranty ? (
            <div className="rounded-2xl border-2 border-emerald-500/70 bg-emerald-50 px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-emerald-950 uppercase tracking-wide">
                      Cảnh báo: Xe còn hiệu lực bảo hành tại Gara
                    </span>
                    <Badge tone="emerald" className="font-semibold">
                      {data.activeWarrantyCount} hạng mục đang bảo hành
                    </Badge>
                  </div>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    Kiểm tra bảng phụ tùng bên dưới trước khi lập báo giá mới để áp dụng chính sách
                    bảo hành (miễn phí / không tính hoa hồng thợ nếu lỗi lặp lại).
                  </p>
                </div>
              </div>
              <LicensePlateBadge plate={data.displayPlate} size="lg" />
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E2E6EC] bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-slate-600">
                <ShieldAlert className="w-5 h-5 text-slate-400" />
                <span>Xe hiện không có hạng mục phụ tùng nào đang trong thời hạn bảo hành.</span>
              </div>
              <LicensePlateBadge plate={data.displayPlate} size="md" />
            </div>
          )}

          {/* Vehicle Specs & Owner Summary Grid */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Vehicle Telemetry Card */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E6EC] p-6 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E6EC]">
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center">
                    <Car className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <LicensePlateBadge plate={data.displayPlate} size="lg" />
                      {data.modelYear && <Badge tone="neutral">Đời {data.modelYear}</Badge>}
                      {data.color && <Badge tone="neutral">Màu {data.color}</Badge>}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0F141B] mt-2">
                      {data.brand} {data.model}
                    </h3>
                  </div>
                </div>

                <div className="rounded-xl bg-[#0F141B] text-white px-4 py-2.5 text-right">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 flex items-center justify-end gap-1">
                    <Gauge className="w-3 h-3 text-[#FB923C]" />
                    ODO gần nhất
                  </div>
                  <div className="font-mono-tech text-lg font-bold text-white mt-0.5">
                    {formatOdo(data.latestOdo)}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 pt-4 text-sm">
                <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                    Số khung (VIN)
                  </div>
                  <div className="font-mono-tech font-semibold text-slate-900 mt-1 break-all">
                    {data.vin || 'Chưa cập nhật'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                    Số máy (Engine No.)
                  </div>
                  <div className="font-mono-tech font-semibold text-slate-900 mt-1">
                    {data.engineNumber || 'Chưa cập nhật'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold flex items-center gap-1">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-400" />
                    Lần thanh toán gần nhất
                  </div>
                  <div className="font-medium text-slate-900 mt-1">
                    {formatDateTime(data.lastServicePaidAt)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                    Nhắc bảo dưỡng kế tiếp
                  </div>
                  <div className="font-medium text-slate-900 mt-1">
                    {data.nextMaintenanceDueDate ? (
                      <>
                        {formatDate(data.nextMaintenanceDueDate)}
                        {data.nextMaintenanceOdo ? (
                          <span className="font-mono-tech text-xs text-slate-500 ml-2">
                            ({formatOdo(data.nextMaintenanceOdo)})
                          </span>
                        ) : null}
                      </>
                    ) : (
                      'Chưa có lịch hẹn'
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Owner Summary Card */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E6EC] p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E6EC]">
                  <div className="flex items-center gap-2.5">
                    <div className="h-10 w-10 rounded-xl bg-slate-100 border border-[#E2E6EC] text-slate-700 flex items-center justify-center">
                      {data.owner.customerType === 'Individual' ? (
                        <User className="w-5 h-5" />
                      ) : (
                        <Building2 className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 font-mono-tech">{data.owner.code}</div>
                      <h3 className="font-display text-base font-bold text-[#0F141B]">
                        {data.owner.fullName}
                      </h3>
                    </div>
                  </div>
                  <Badge tone={CUSTOMER_TYPE_LABEL[data.owner.customerType].tone}>
                    {CUSTOMER_TYPE_LABEL[data.owner.customerType].label}
                  </Badge>
                </div>

                <div className="space-y-3 pt-4 text-sm">
                  <div className="flex items-center gap-2.5 text-slate-700">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="font-mono-tech font-semibold">{data.owner.phone}</span>
                  </div>
                  {data.owner.email && (
                    <div className="flex items-center gap-2.5 text-slate-600">
                      <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{data.owner.email}</span>
                    </div>
                  )}
                  {data.owner.address && (
                    <div className="flex items-start gap-2.5 text-slate-600">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>{data.owner.address}</span>
                    </div>
                  )}
                  {data.owner.taxCode && (
                    <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-[#E2E6EC]">
                      <span className="font-semibold">MST:</span>
                      <span className="font-mono-tech font-semibold text-slate-900">
                        {data.owner.taxCode}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E2E6EC] grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3">
                  <div className="text-[11px] text-slate-500">Công nợ hiện tại</div>
                  <div
                    className={cn(
                      'font-mono-tech text-sm font-bold mt-0.5',
                      data.owner.currentReceivableBalance > 0 ? 'text-red-600' : 'text-slate-900',
                    )}
                  >
                    {formatVnd(data.owner.currentReceivableBalance)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3">
                  <div className="text-[11px] text-slate-500">Hạn mức nợ</div>
                  <div className="font-mono-tech text-sm font-bold text-slate-900 mt-0.5">
                    {formatVnd(data.owner.creditLimit)}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* ODO History Timeline & Replaced Parts History */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* ODO Timeline */}
            <section className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E6EC] p-6 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E6EC]">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-[#EA580C]" />
                  <h3 className="font-display text-base font-bold text-[#0F141B]">
                    Lịch sử ODO vào xưởng
                  </h3>
                </div>
                <Badge tone="neutral">{data.odoHistories.length} lần</Badge>
              </div>

              {data.odoHistories.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Chưa có bản ghi ODO nào từ các lệnh sửa chữa.
                </div>
              ) : (
                <ol className="mt-5 relative border-l-2 border-slate-200 ml-2.5 space-y-5">
                  {data.odoHistories.map((item, idx) => (
                    <li key={item.id} className="pl-5 relative">
                      <span
                        className={cn(
                          'absolute -left-[7px] top-1 h-3 w-3 rounded-full border-2 border-white',
                          idx === 0 ? 'bg-[#EA580C]' : 'bg-slate-400',
                        )}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-sm font-bold text-[#0F141B]">
                          {formatOdo(item.odoReading)}
                        </span>
                        <Badge tone="neutral" className="font-mono-tech">
                          {item.roNumber}
                        </Badge>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {formatDateTime(item.recordedAt)}
                      </div>
                      {item.isMeterResetOverride && (
                        <div className="mt-1.5">
                          <Badge tone="amber">Admin xác nhận tua / thay đồng hồ</Badge>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* Service & Parts Warranty History */}
            <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs">
              <div className="px-6 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PackageCheck className="w-4 h-4 text-[#EA580C]" />
                  <h3 className="font-display text-base font-bold text-[#0F141B]">
                    Lịch sử Phụ tùng đã thay & Bảo hành
                  </h3>
                </div>
                <Badge tone="neutral">{data.servicePartHistories.length} hạng mục</Badge>
              </div>

              {data.servicePartHistories.length === 0 ? (
                <EmptyState
                  icon={<Wrench className="w-5 h-5" />}
                  title="Chưa có lịch sử thay thế phụ tùng"
                  description="Xe chưa có hạng mục phụ tùng hoặc dịch vụ nào đã nghiệm thu hoàn tất."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-3 px-4 font-semibold">Phụ tùng / Hạng mục</th>
                        <th className="py-3 px-4 font-semibold">Lệnh RO</th>
                        <th className="py-3 px-4 font-semibold text-right">SL</th>
                        <th className="py-3 px-4 font-semibold text-right">ODO lắp</th>
                        <th className="py-3 px-4 font-semibold">Chính sách BH</th>
                        <th className="py-3 px-4 font-semibold">Trạng thái BH</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EC]">
                      {data.servicePartHistories.map((part) => (
                        <tr
                          key={part.roLineItemId}
                          className={cn(
                            'hover:bg-slate-50/70 transition-colors',
                            part.isUnderWarranty && 'bg-emerald-50/35',
                          )}
                        >
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{part.itemName}</div>
                            <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                              {part.itemCode} · Ngày lắp: {formatDate(part.installedAt)}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono-tech text-xs text-slate-700 whitespace-nowrap">
                            {part.roNumber}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tech whitespace-nowrap">
                            {formatNumber(part.quantity)} {part.unit}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-tech text-xs text-slate-700 whitespace-nowrap">
                            {formatOdo(part.installOdo)}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {part.warrantyMonths > 0 || part.warrantyKm > 0 ? (
                              <div>
                                <div>
                                  {part.warrantyMonths} tháng / {formatNumber(part.warrantyKm)} km
                                </div>
                                {part.warrantyExpiresAt && (
                                  <div className="text-[11px] text-slate-500">
                                    Hết hạn: {formatDate(part.warrantyExpiresAt)}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">Không bảo hành</span>
                            )}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {part.isUnderWarranty ? (
                              <Badge tone="emerald" className="font-semibold">
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Còn bảo hành
                              </Badge>
                            ) : (
                              <Badge tone="neutral">Không còn BH</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
