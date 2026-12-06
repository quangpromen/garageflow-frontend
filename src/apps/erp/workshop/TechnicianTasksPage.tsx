import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  EyeOff,
  Gauge,
  MapPin,
  Package,
  Play,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { DviRiskLevel, FulfillmentStatus, LaborTaskStatus } from '@/shared/types/api';
import { Badge, Button, EmptyState, LicensePlateBadge } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber, formatOdo } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { completeTechnicianTask, getMyTasks, startTechnicianTask } from './workshopApi';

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

type TaskTabFilter = 'all' | 'ready' | 'in_progress' | 'done';

export function TechnicianTasksPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [filterTab, setFilterTab] = useState<TaskTabFilter>('all');
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);

  const tasksQuery = useQuery({
    queryKey: ['erp', user?.role, 'my-tasks'],
    queryFn: getMyTasks,
  });

  const startMutation = useMutation({
    mutationFn: (lineItemId: string) => {
      setPendingTaskId(lineItemId);
      return startTechnicianTask(lineItemId);
    },
    onSuccess: (res) => {
      toast.success(`Đã bắt đầu thi công: ${res.itemName} (${res.roNumber})`);
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setPendingTaskId(null),
  });

  const completeMutation = useMutation({
    mutationFn: (lineItemId: string) => {
      setPendingTaskId(lineItemId);
      return completeTechnicianTask(lineItemId);
    },
    onSuccess: (res) => {
      toast.success(`Đã hoàn thành đầu việc: ${res.itemName} (${res.roNumber})`);
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setPendingTaskId(null),
  });

  const tasks = tasksQuery.data ?? [];

  const counts = useMemo(
    () => ({
      all: tasks.length,
      ready: tasks.filter(
        (t) => t.laborTaskStatus === 'Assigned' || t.laborTaskStatus === 'Rework',
      ).length,
      in_progress: tasks.filter((t) => t.laborTaskStatus === 'InProgress').length,
      done: tasks.filter(
        (t) => t.laborTaskStatus === 'Completed' || t.laborTaskStatus === 'QcVerified',
      ).length,
    }),
    [tasks],
  );

  const filteredTasks = useMemo(() => {
    switch (filterTab) {
      case 'ready':
        return tasks.filter(
          (t) => t.laborTaskStatus === 'Assigned' || t.laborTaskStatus === 'Rework',
        );
      case 'in_progress':
        return tasks.filter((t) => t.laborTaskStatus === 'InProgress');
      case 'done':
        return tasks.filter(
          (t) => t.laborTaskStatus === 'Completed' || t.laborTaskStatus === 'QcVerified',
        );
      default:
        return tasks;
    }
  }, [tasks, filterTab]);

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

      {/* Filter Tabs */}
      {!tasksQuery.isLoading && !tasksQuery.isError && tasks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'Tất cả', count: counts.all },
              { id: 'ready', label: 'Chờ bắt đầu / Rework', count: counts.ready },
              { id: 'in_progress', label: 'Đang thi công', count: counts.in_progress },
              { id: 'done', label: 'Đã hoàn thành', count: counts.done },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                filterTab === tab.id
                  ? 'bg-[#0F141B] text-white border-[#0F141B]'
                  : 'bg-white text-slate-700 border-[#E2E6EC] hover:bg-slate-50',
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'rounded-md px-1.5 py-0.5 font-mono-tech text-[11px]',
                  filterTab === tab.id ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600',
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      )}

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
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E2E6EC]">
          <EmptyState
            icon={<ClipboardCheck className="w-5 h-5" />}
            title={
              tasks.length === 0
                ? 'Chưa có đầu việc nào được phân công'
                : 'Không có đầu việc nào ở bộ lọc này'
            }
            description={
              tasks.length === 0
                ? 'Khi Cố vấn Dịch vụ gán hạng mục công việc kỹ thuật, danh sách sẽ hiển thị tại đây.'
                : 'Hãy chọn tab "Tất cả" để xem toàn bộ đầu việc kỹ thuật của bạn.'
            }
          />
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {filteredTasks.map((task) => {
            const statusMeta = TASK_STATUS_META[task.laborTaskStatus];
            const riskMeta = RISK_META[task.dviRiskLevel];
            const isActionPending = pendingTaskId === task.lineItemId;
            const canStart =
              (task.laborTaskStatus === 'Assigned' || task.laborTaskStatus === 'Rework') &&
              task.repairOrderStatus === 'InProgress';
            const waitingForBay =
              (task.laborTaskStatus === 'Assigned' || task.laborTaskStatus === 'Rework') &&
              task.repairOrderStatus !== 'InProgress';
            const canComplete =
              task.laborTaskStatus === 'InProgress' && task.repairOrderStatus === 'InProgress';

            return (
              <article
                key={task.lineItemId}
                data-task-item={task.itemCode}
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
                      {task.isWarrantyRework && (
                        <Badge tone="amber">
                          <ShieldAlert className="w-3 h-3" />
                          Bảo hành / Rework
                        </Badge>
                      )}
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

                    {task.qcNote && (
                      <div className="mt-2.5 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-900 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold">Phản hồi QC cần khắc phục: </span>
                          {task.qcNote}
                        </div>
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

                {/* Interactive Task Action Bar + Timestamps */}
                <div className="pt-3 border-t border-[#E2E6EC] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {canStart && (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={isActionPending}
                          disabled={pendingTaskId !== null && !isActionPending}
                          onClick={() => startMutation.mutate(task.lineItemId)}
                        >
                          <Play className="w-3.5 h-3.5" />
                          Bắt đầu thi công
                        </Button>
                      )}

                      {waitingForBay && (
                        <Button size="sm" variant="outline" disabled>
                          Chờ đưa xe lên cầu nâng
                        </Button>
                      )}

                      {canComplete && (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={isActionPending}
                          disabled={pendingTaskId !== null && !isActionPending}
                          onClick={() => completeMutation.mutate(task.lineItemId)}
                          className="bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Hoàn thành công việc
                        </Button>
                      )}

                      {(task.laborTaskStatus === 'Completed' ||
                        task.laborTaskStatus === 'QcVerified') && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4" />
                          {task.laborTaskStatus === 'QcVerified'
                            ? 'Đã nghiệm thu QC'
                            : 'Đã hoàn thành · Chờ QC'}
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/app/repair-orders/${task.repairOrderId}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
                    >
                      Chi tiết RO
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>Thợ phụ trách: {task.technicianName || '—'}</span>
                    <div className="font-mono-tech">
                      {task.startedAt
                        ? `Bắt đầu: ${formatDateTime(task.startedAt)}`
                        : 'Chưa bắt đầu'}
                      {task.completedAt ? ` · Xong: ${formatDateTime(task.completedAt)}` : ''}
                    </div>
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
