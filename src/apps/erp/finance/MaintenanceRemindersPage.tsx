import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BellRing, Check, PhoneCall, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { ReminderStatus } from '@/shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  LicensePlateBadge,
  Pagination,
  TableSkeleton,
} from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDate, formatDateTime } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import {
  getMaintenanceReminders,
  updateMaintenanceReminderStatus,
} from './financeApi';
import { REMINDER_STATUS_META, REMINDER_TRIGGER_META } from './financeBadges';

export function MaintenanceRemindersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<ReminderStatus | ''>('');
  const [page, setPage] = useState(1);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const remindersQuery = useQuery({
    queryKey: ['erp', user?.role, 'maintenance-reminders', { statusFilter, page }],
    queryFn: () =>
      getMaintenanceReminders({
        status: statusFilter,
        page,
        pageSize: 15,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ReminderStatus }) => {
      setUpdatingId(id);
      return updateMaintenanceReminderStatus(id, { status });
    },
    onSuccess: (res) => {
      toast.success(
        `Đã cập nhật lịch nhắc xe ${res.displayPlate} -> ${REMINDER_STATUS_META[res.status].label}`,
      );
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setUpdatingId(null),
  });

  const items = remindersQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Status Tabs */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: '', label: 'Tất cả lịch nhắc' },
              { id: 'Pending', label: 'Chờ liên hệ' },
              { id: 'Sent', label: 'Đã gửi nhắc' },
              { id: 'ConvertedToRO', label: 'Đã tạo RO mới' },
              { id: 'Dismissed', label: 'Đã bỏ qua' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id || 'all'}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={cn(
                'h-9 px-3.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer',
                statusFilter === tab.id
                  ? 'bg-[#0F141B] text-white border-[#0F141B]'
                  : 'bg-white text-slate-700 border-[#E2E6EC] hover:bg-slate-50',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-500">
          Tổng số:{' '}
          <strong className="font-mono-tech text-slate-900">
            {remindersQuery.data?.totalCount ?? 0}
          </strong>{' '}
          xe đến kỳ bảo dưỡng
        </div>
      </section>

      {/* Reminders Table */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] shadow-xs overflow-hidden">
        {remindersQuery.isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={4} cols={7} />
          </div>
        ) : remindersQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(remindersQuery.error)}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<BellRing className="w-5 h-5" />}
            title="Chưa có xe đến kỳ nhắc bảo dưỡng"
            description="Hangfire Job MaintenanceReminderScanJob (hoặc Trigger tay trên /hangfire) sẽ tự động quét các xe quá 180 ngày chưa quay lại xưởng."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">Xe & Biển số</th>
                    <th className="py-3.5 px-4">Khách hàng</th>
                    <th className="py-3.5 px-4">Lần vào xưởng gần nhất</th>
                    <th className="py-3.5 px-4">Điều kiện kích hoạt</th>
                    <th className="py-3.5 px-4">Ngày đến hạn</th>
                    <th className="py-3.5 px-4">Trạng thái</th>
                    <th className="py-3.5 px-4 text-right">Chăm sóc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {items.map((item) => {
                    const statusMeta = REMINDER_STATUS_META[item.status];
                    const triggerMeta = REMINDER_TRIGGER_META[item.triggerReason];
                    const isBusy = updatingId === item.id;

                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 align-top">
                        <td className="py-3.5 px-4">
                          <LicensePlateBadge plate={item.displayPlate} />
                          <div className="font-semibold text-slate-800 mt-1.5">
                            {item.vehicleBrandModel}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{item.customerName}</div>
                          <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                            {item.customerPhone}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <Link
                            to={`/app/repair-orders/${item.lastRepairOrderId}`}
                            className="font-mono-tech font-bold text-[#EA580C] hover:underline"
                          >
                            {item.lastRoNumber}
                          </Link>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Thanh toán: {formatDateTime(item.lastServicePaidAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge tone={triggerMeta.tone}>{triggerMeta.label}</Badge>
                        </td>

                        <td className="py-3.5 px-4 font-mono-tech font-semibold text-slate-800 whitespace-nowrap">
                          {formatDate(item.dueDate)}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                          {item.sentAt && (
                            <div className="text-[11px] text-slate-400 mt-1">
                              Nhắc lúc {formatDateTime(item.sentAt)}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {item.status === 'Pending' && (
                              <Button
                                size="sm"
                                variant="primary"
                                loading={isBusy}
                                onClick={() =>
                                  statusMutation.mutate({ id: item.id, status: 'Sent' })
                                }
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                                Đã liên hệ
                              </Button>
                            )}
                            {(item.status === 'Pending' || item.status === 'Sent') && (
                              <>
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  loading={isBusy}
                                  onClick={() =>
                                    statusMutation.mutate({
                                      id: item.id,
                                      status: 'ConvertedToRO',
                                    })
                                  }
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Đã tạo RO
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  loading={isBusy}
                                  onClick={() =>
                                    statusMutation.mutate({ id: item.id, status: 'Dismissed' })
                                  }
                                  title="Bỏ qua nhắc lịch này"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </Button>
                              </>
                            )}
                            <Link to={`/app/lookup?plate=${encodeURIComponent(item.displayPlate)}`}>
                              <Button size="sm" variant="outline" title="Tra cứu hồ sơ xe">
                                <Search className="w-3.5 h-3.5" />
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {remindersQuery.data && (
              <Pagination
                page={page}
                totalPages={remindersQuery.data.totalPages}
                totalCount={remindersQuery.data.totalCount}
                pageSize={remindersQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </section>
    </div>
  );
}
