import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ClipboardCheck,
  ExternalLink,
  EyeOff,
  Gauge,
  MapPin,
  Package,
  Wrench,
} from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { DviRiskLevel, FulfillmentStatus, LaborTaskStatus } from '@/shared/types/api';
import { Badge, EmptyState, LicensePlateBadge } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber, formatOdo } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { getMyTasks } from './workshopApi';

const TASK_STATUS_META: Record<
  LaborTaskStatus,
  { label: string; tone: 'neutral' | 'sky' | 'orange' | 'emerald' | 'red' | 'amber' }
> = {
  NotApplicable: { label: '—', tone: 'neutral' },
  Assigned: { label: 'Đã giao việc', tone: 'sky' },
  InProgress: { label: 'Đang thi công', tone: 'orange' },
  Completed: { label: 'Hoàn thành (Chờ QC)', tone: 'emerald' },
  QcVerified: { label: 'Đã nghiệm thu QC', tone: 'emerald' },
  Rework: { label: 'Cần làm lại (Rework)', tone: 'red' },
};

const RISK_META: Record<DviRiskLevel, { label: string; tone: 'red' | 'amber' | 'emerald' }> = {
  Red: { label: 'RED · Khẩn cấp', tone: 'red' },
  Yellow: { label: 'YELLOW · Lưu ý', tone: 'amber' },
  Green: { label: 'GREEN · Tiêu chuẩn', tone: 'emerald' },
};

const FULFILLMENT_META: Record<
  FulfillmentStatus,
  { label: string; tone: 'neutral' | 'emerald' | 'amber' | 'red' | 'sky' }
> = {
  NotApplicable: { label: '—', tone: 'neutral' },
  PendingApproval: { label: 'Chờ duyệt', tone: 'neutral' },
  Reserved: { label: 'Đã giữ chỗ kho', tone: 'amber' },
  Shortage: { label: 'Thiếu hàng', tone: 'red' },
  OrderedBuyIn: { label: 'Đang đặt mua ngoài', tone: 'sky' },
  Issued: { label: 'Đã xuất kho', tone: 'emerald' },
  ReceivedBuyIn: { label: 'Đã nhận hàng ngoài', tone: 'emerald' },
  ReturnPending: { label: 'Chờ trả kho', tone: 'amber' },
  Returned: { label: 'Đã hoàn kho', tone: 'neutral' },
};

export function TechnicianTasksPage() {
  const { user } = useAuth();

  const tasksQuery = useQuery({
    queryKey: ['erp', user?.role, 'my-tasks'],
    queryFn: getMyTasks,
  });

  const tasks = tasksQuery.data ?? [];

  return (
    <div className="space-y-5">
      {/* AI-RULE-06 Zero-Price Privacy Notice */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 shadow-2xs">
        <div className="flex items-center gap-2">
          <EyeOff className="w-4 h-4 text-[#0F141B] shrink-0" />
          <span>
            <strong>Chế độ Kỹ thuật viên (AI-RULE-06):</strong> Giao diện chỉ hiển thị thông số kỹ
            thuật, cầu nâng & vị trí kệ phụ tùng. Toàn bộ đơn giá bán, chiết khấu, VAT và giá vốn
            được ẩn 100% ở cả API lẫn UI.
          </span>
        </div>
        <Badge tone="slate">
          {user?.role === 'Admin' ? 'Xem toàn xưởng' : `Thợ: ${user?.fullName}`}
        </Badge>
      </div>

      {tasksQuery.isLoading ? (
        <div className="grid lg:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-56 rounded-2xl bg-white border border-[#E2E6EC] p-5 animate-pulse"
            />
          ))}
        </div>
      ) : tasksQuery.isError ? (
        <div className="rounded-2xl bg-white border border-red-200 p-6 text-sm text-red-600">
          {getErrorMessage(tasksQuery.error)}
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E6EC]">
          <EmptyState
            icon={<ClipboardCheck className="w-5 h-5" />}
            title="Chưa có đầu việc nào được phân công"
            description="Khi Cố vấn Dịch vụ gán hạng mục công việc kỹ thuật, danh sách sẽ hiển thị tại đây."
          />
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {tasks.map((task) => {
            const statusMeta = TASK_STATUS_META[task.laborTaskStatus];
            const riskMeta = RISK_META[task.dviRiskLevel];

            return (
              <article
                key={task.lineItemId}
                className="rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  {/* Header: Plate + RO + Task Status */}
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3.5 border-b border-[#E2E6EC]">
                    <div className="flex items-center gap-3">
                      <LicensePlateBadge plate={task.displayPlate} />
                      <div>
                        <div className="font-mono-tech text-xs font-bold text-[#0F141B]">
                          {task.roNumber}
                        </div>
                        <div className="text-xs text-slate-600">
                          {task.brand} {task.model}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge tone={riskMeta.tone}>{riskMeta.label}</Badge>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </div>
                  </div>

                  {/* Task Title & Bay */}
                  <div className="mt-3.5">
                    <div className="font-mono-tech text-[11px] text-slate-500">{task.itemCode}</div>
                    <h3 className="font-display text-base font-bold text-[#0F141B] mt-0.5">
                      {task.itemName}
                    </h3>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Gauge className="w-3.5 h-3.5 text-slate-400" />
                        ODO: <strong className="font-mono-tech">{formatOdo(task.intakeOdo)}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Wrench className="w-3.5 h-3.5 text-slate-400" />
                        {task.serviceBayName || 'Chưa gán cầu nâng'}
                      </span>
                    </div>

                    {task.dviFindingNote && (
                      <div className="mt-2.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                        <span className="font-semibold">Ghi chú kỹ thuật: </span>
                        {task.dviFindingNote}
                      </div>
                    )}
                  </div>

                  {/* Parts to Install Checklist */}
                  <div className="mt-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
                      <Package className="w-3.5 h-3.5 text-[#EA580C]" />
                      Phụ tùng lắp kèm ({task.partsToInstall.length})
                    </div>

                    {task.partsToInstall.length === 0 ? (
                      <div className="text-xs text-slate-400 italic">
                        Hạng mục thuần công dịch vụ, không kèm phụ tùng.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {task.partsToInstall.map((part) => {
                          const fulMeta = FULFILLMENT_META[part.fulfillmentStatus];
                          return (
                            <div
                              key={part.id}
                              className="rounded-xl bg-slate-50 border border-[#E2E6EC] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-slate-900 truncate">
                                  {part.itemName}
                                </div>
                                <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                                  <span>{part.sku}</span>
                                  <span>·</span>
                                  <span>
                                    SL: {formatNumber(part.quantity)} {part.unit}
                                  </span>
                                  {part.shelfLocation && (
                                    <>
                                      <span>·</span>
                                      <span className="inline-flex items-center gap-0.5 text-slate-700 font-semibold">
                                        <MapPin className="w-3 h-3" />
                                        {part.shelfLocation}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                              <Badge tone={fulMeta.tone}>{fulMeta.label}</Badge>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Timestamps & RO Link Footer */}
                <div
                  className={cn(
                    'pt-3 border-t border-[#E2E6EC] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span>Thợ phụ trách: {task.technicianName || '—'}</span>
                    <Link
                      to={`/app/repair-orders/${task.repairOrderId}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:text-[#C2410C]"
                    >
                      Chi tiết RO
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                  <div className="font-mono-tech">
                    {task.startedAt ? `Bắt đầu: ${formatDateTime(task.startedAt)}` : 'Chưa bắt đầu'}
                    {task.completedAt ? ` · Xong: ${formatDateTime(task.completedAt)}` : ''}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
