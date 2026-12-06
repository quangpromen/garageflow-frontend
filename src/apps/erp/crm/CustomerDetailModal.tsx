import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Car, ExternalLink, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { CustomerType } from '@/shared/types/api';
import { Badge, Button, LicensePlateBadge, Modal } from '@/shared/ui';
import { formatDate, formatOdo, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { getCustomerById } from './crmApi';

interface CustomerDetailModalProps {
  customerId: string | null;
  onClose: () => void;
}

const TYPE_BADGE: Record<CustomerType, { label: string; tone: 'neutral' | 'sky' | 'orange' }> = {
  Individual: { label: 'Cá nhân', tone: 'neutral' },
  Corporate: { label: 'Doanh nghiệp', tone: 'sky' },
  Insurance: { label: 'Hãng bảo hiểm', tone: 'orange' },
};

export function CustomerDetailModal({ customerId, onClose }: CustomerDetailModalProps) {
  const { user } = useAuth();

  const detailQuery = useQuery({
    queryKey: ['erp', user?.role, 'customer-detail', customerId],
    queryFn: () => getCustomerById(customerId!),
    enabled: Boolean(customerId),
  });

  const customer = detailQuery.data;

  return (
    <Modal
      open={Boolean(customerId)}
      onClose={onClose}
      title={customer ? `${customer.fullName} (${customer.code})` : 'Chi tiết Khách hàng'}
      subtitle="Thông tin liên hệ, công nợ & danh sách xe sở hữu"
      size="lg"
      footer={
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      {detailQuery.isLoading ? (
        <div className="py-12 flex items-center justify-center gap-3 text-sm text-slate-600">
          <span className="h-4 w-4 rounded-full border-2 border-[#EA580C] border-t-transparent animate-spin" />
          Đang tải chi tiết khách hàng...
        </div>
      ) : detailQuery.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          {getErrorMessage(detailQuery.error)}
        </div>
      ) : customer ? (
        <div className="space-y-6">
          {/* Header & Contact */}
          <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone={TYPE_BADGE[customer.customerType].tone}>
                  {TYPE_BADGE[customer.customerType].label}
                </Badge>
                <span className="font-mono-tech text-xs text-slate-500">{customer.code}</span>
              </div>
              <span className="text-xs text-slate-500">
                Ngày tạo: {formatDate(customer.createdAt)}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5 text-sm">
              <div className="flex items-center gap-2 text-slate-800">
                <Phone className="w-4 h-4 text-slate-400" />
                <span className="font-mono-tech font-semibold">{customer.phone}</span>
              </div>
              {customer.email && (
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <span className="truncate">{customer.email}</span>
                </div>
              )}
              {customer.address && (
                <div className="sm:col-span-2 flex items-start gap-2 text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{customer.address}</span>
                </div>
              )}
              {customer.taxCode && (
                <div className="sm:col-span-2 text-xs text-slate-600">
                  Mã số thuế:{' '}
                  <span className="font-mono-tech font-semibold text-slate-900">
                    {customer.taxCode}
                  </span>
                </div>
              )}
            </div>

            {customer.notes && (
              <div className="text-xs text-slate-600 bg-white rounded-lg border border-[#E2E6EC] px-3 py-2">
                <span className="font-semibold text-slate-800">Ghi chú: </span>
                {customer.notes}
              </div>
            )}
          </div>

          {/* Credit & Receivable Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#E2E6EC] p-3">
              <div className="text-[11px] text-slate-500">Công nợ hiện tại</div>
              <div className="font-mono-tech text-sm font-bold text-red-600 mt-1">
                {formatVnd(customer.currentReceivableBalance)}
              </div>
            </div>
            <div className="rounded-xl border border-[#E2E6EC] p-3">
              <div className="text-[11px] text-slate-500">Hạn mức công nợ</div>
              <div className="font-mono-tech text-sm font-bold text-slate-900 mt-1">
                {formatVnd(customer.creditLimit)}
              </div>
            </div>
            <div className="rounded-xl border border-[#E2E6EC] p-3">
              <div className="text-[11px] text-slate-500">Hạn mức còn lại</div>
              <div className="font-mono-tech text-sm font-bold text-emerald-700 mt-1">
                {formatVnd(customer.availableCredit)}
              </div>
            </div>
            <div className="rounded-xl border border-[#E2E6EC] p-3">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Shield className="w-3 h-3 text-slate-400" />
                Số ngày nợ
              </div>
              <div className="font-mono-tech text-sm font-bold text-slate-900 mt-1">
                {customer.paymentTermDays} ngày
              </div>
            </div>
          </div>

          {/* Owned Vehicles */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-[#EA580C]" />
                <h3 className="font-display text-sm font-bold text-[#0F141B]">
                  Xe thuộc sở hữu ({customer.vehicles.length})
                </h3>
              </div>
            </div>

            {customer.vehicles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                Khách hàng này chưa có xe nào được đăng ký.
              </div>
            ) : (
              <div className="space-y-2.5">
                {customer.vehicles.map((v) => (
                  <div
                    key={v.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] bg-white p-3.5 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <LicensePlateBadge plate={v.displayPlate} />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {v.brand} {v.model}
                          {v.modelYear ? ` (${v.modelYear})` : ''}
                        </div>
                        <div className="text-xs text-slate-500 font-mono-tech">
                          ODO: {formatOdo(v.latestOdo)}
                          {v.nextMaintenanceDueDate
                            ? ` · BD kế tiếp: ${formatDate(v.nextMaintenanceDueDate)}`
                            : ''}
                        </div>
                      </div>
                    </div>

                    <Link
                      to={`/app/lookup?plate=${encodeURIComponent(v.displayPlate)}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
                    >
                      Tra cứu lịch sử & BH
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
