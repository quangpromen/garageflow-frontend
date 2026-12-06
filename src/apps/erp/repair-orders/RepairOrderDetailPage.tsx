import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  EyeOff,
  FileDown,
  FilePlus2,
  Fuel,
  Gauge,
  MapPin,
  Package,
  Pencil,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  User,
  Wallet,
  Wrench,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import {
  hasAdminLineCosts,
  isAdminRoDetail,
  isAdvisorOrAdminRoDetail,
  isTechnicianRoDetail,
  isWarehouseRoDetail,
  type AdminRoLineItemDto,
  type AdvisorRoLineItemDto,
  type RepairOrderStatus,
  type SendQuoteResponseDto,
} from '@/shared/types/api';
import { Badge, Button, LicensePlateBadge, Modal } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber, formatOdo, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import {
  canApproveDiscountOverride,
  canFulfillWarehouseParts,
  canManageRepairOrders,
  canRequestPartReturn,
} from '../config/rbac';
import { WarehouseRoFulfillmentPanel } from '../inventory/WarehouseRoFulfillmentPanel';
import { SplitPaymentCheckoutModal } from '../finance/SplitPaymentCheckoutModal';
import { QuoteDraftBuilderModal } from './QuoteDraftBuilderModal';
import { RoMediaUploadModal } from './RoMediaUploadModal';
import {
  ApproveByAdvisorModal,
  AssignBayModal,
  CancelRoModal,
  DiscountOverrideModal,
  QcReviewModal,
  RequestPartReturnModal,
  SendQuoteSuccessModal,
} from './RoWorkflowModals';
import { SupplementalQuoteModal } from './SupplementalQuoteModal';
import {
  downloadRoPdf,
  getRepairOrderById,
  sendQuote,
  submitQc,
  type RoPdfType,
} from './repairOrdersApi';
import { completeTechnicianTask, startTechnicianTask } from '../workshop/workshopApi';
import {
  APPROVAL_STATUS_META,
  DVI_RISK_META,
  FULFILLMENT_STATUS_META,
  INTAKE_SLOT_LABEL,
  KANBAN_STAGE_META,
  LABOR_STATUS_META,
  LINE_TYPE_META,
  QUOTE_REVISION_STATUS_META,
  RO_STATUS_META,
} from './roBadges';

const MAIN_PIPELINE: RepairOrderStatus[] = [
  'Received',
  'Quoted',
  'Approved',
  'InProgress',
  'QC',
  'Completed',
  'Paid',
];

export function RepairOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const canManage = user ? canManageRepairOrders(user.role) : false;
  const canOverrideDiscount = user ? canApproveDiscountOverride(user.role) : false;
  const canFulfill = user ? canFulfillWarehouseParts(user.role) : false;
  const canReturn = user ? canRequestPartReturn(user.role) : false;

  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [suppModalOpen, setSuppModalOpen] = useState(false);
  const [mediaUploadOpen, setMediaUploadOpen] = useState(false);
  const [sentQuoteResult, setSentQuoteResult] = useState<SendQuoteResponseDto | null>(null);
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [assignBayOpen, setAssignBayOpen] = useState(false);
  const [qcReviewOpen, setQcReviewOpen] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [returnItem, setReturnItem] = useState<
    AdvisorRoLineItemDto | AdminRoLineItemDto | null
  >(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<{ url: string; title: string } | null>(
    null,
  );
  const [downloadingPdf, setDownloadingPdf] = useState<RoPdfType | null>(null);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);

  const roQuery = useQuery({
    queryKey: ['erp', user?.role, 'repair-order-detail', id],
    queryFn: () => getRepairOrderById(id!),
    enabled: Boolean(id),
  });

  const sendQuoteMutation = useMutation({
    mutationFn: () => sendQuote(id!),
    onSuccess: (res) => {
      toast.success(`Đã gửi báo giá v${res.revisionNumber} cho ${res.roNumber}`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      setSentQuoteResult(res);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const submitQcMutation = useMutation({
    mutationFn: () => submitQc(id!),
    onSuccess: () => {
      toast.success('Đã chuyển lệnh sang bước Kiểm tra QC!');
      queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const startTaskMutation = useMutation({
    mutationFn: (lineItemId: string) => {
      setPendingTaskId(lineItemId);
      return startTechnicianTask(lineItemId);
    },
    onSuccess: (res) => {
      toast.success(`Đã bắt đầu thi công: ${res.itemName}`);
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setPendingTaskId(null),
  });

  const completeTaskMutation = useMutation({
    mutationFn: (lineItemId: string) => {
      setPendingTaskId(lineItemId);
      return completeTechnicianTask(lineItemId);
    },
    onSuccess: (res) => {
      toast.success(`Đã hoàn thành đầu việc: ${res.itemName}`);
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
    onSettled: () => setPendingTaskId(null),
  });

  async function handlePdfDownload(type: RoPdfType, roNumber: string) {
    if (!id) return;
    setDownloadingPdf(type);
    try {
      await downloadRoPdf(id, roNumber, type);
      toast.success(`Đã xuất chứng từ PDF (${type})`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloadingPdf(null);
    }
  }

  if (roQuery.isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-12 flex items-center justify-center gap-3">
        <span className="h-5 w-5 rounded-full border-2 border-[#EA580C] border-t-transparent animate-spin" />
        <span className="text-sm font-medium text-slate-600">
          Đang tải hồ sơ Lệnh sửa chữa...
        </span>
      </div>
    );
  }

  if (roQuery.isError || !roQuery.data) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-8 space-y-4">
        <div className="text-sm font-semibold text-red-700">
          {getErrorMessage(roQuery.error)}
        </div>
        <Link to={user?.role === 'Technician' ? '/app/workshop/my-tasks' : '/app/repair-orders'}>
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4" />
            Quay lại danh sách
          </Button>
        </Link>
      </div>
    );
  }

  const ro = roQuery.data;
  const statusMeta = RO_STATUS_META[ro.status];
  const kanbanMeta = KANBAN_STAGE_META[ro.kanbanStage];
  const currentStepIdx = MAIN_PIPELINE.indexOf(ro.status);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + PDF Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={user?.role === 'Technician' ? '/app/workshop/my-tasks' : '/app/repair-orders'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#EA580C]"
        >
          <ArrowLeft className="w-4 h-4" />
          {user?.role === 'Technician' ? 'Về Công việc của tôi' : 'Về danh sách Lệnh sửa chữa'}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {(user?.role === 'Admin' || user?.role === 'ServiceAdvisor') && (
            <Button
              size="sm"
              variant="outline"
              loading={downloadingPdf === 'quote'}
              onClick={() => handlePdfDownload('quote', ro.roNumber)}
            >
              <FileDown className="w-3.5 h-3.5" />
              Báo giá PDF
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            loading={downloadingPdf === 'job-card'}
            onClick={() => handlePdfDownload('job-card', ro.roNumber)}
          >
            <FileDown className="w-3.5 h-3.5" />
            Phiếu giao việc PDF
          </Button>

          {(user?.role === 'Admin' || user?.role === 'ServiceAdvisor') &&
            (ro.status === 'Completed' || ro.status === 'Paid') && (
              <Button
                size="sm"
                variant="outline"
                loading={downloadingPdf === 'invoice'}
                onClick={() => handlePdfDownload('invoice', ro.roNumber)}
              >
                <FileDown className="w-3.5 h-3.5" />
                Hóa đơn PDF
              </Button>
            )}
        </div>
      </div>

      {/* State Machine Header & Stepper */}
      <section className="bg-white rounded-2xl border border-[#E2E6EC] p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3.5">
            <LicensePlateBadge plate={ro.displayPlate} size="lg" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono-tech text-lg font-bold text-[#0F141B]">
                  {ro.roNumber}
                </span>
                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                <Badge tone={kanbanMeta.tone}>{kanbanMeta.label}</Badge>
              </div>
              <div className="text-sm text-slate-600 mt-1">
                {isTechnicianRoDetail(ro) ? `${ro.brand} ${ro.model}` : ro.vehicleBrandModel}
                {ro.serviceBayName ? ` · ${ro.serviceBayName}` : ''}
              </div>
            </div>
          </div>

          {/* Physical DTO Masking Indicator */}
          {isAdminRoDetail(ro) ? (
            <div className="rounded-xl bg-[#0F141B] text-white px-4 py-2.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Lãi ròng dự kiến (Admin Only)
              </div>
              <div className="font-mono-tech text-lg font-bold text-emerald-400 mt-0.5">
                {formatVnd(ro.netProfitPreview)}
              </div>
            </div>
          ) : (
            <Badge tone="sky">
              <EyeOff className="w-3.5 h-3.5" />
              {isAdvisorOrAdminRoDetail(ro)
                ? 'AdvisorRoDetailDto (Ẩn giá vốn & lãi)'
                : isWarehouseRoDetail(ro)
                  ? 'WarehouseRoDetailDto (Ẩn giá bán)'
                  : 'TechnicianRoDetailDto (Ẩn 100% giá tiền)'}
            </Badge>
          )}
        </div>

        {/* 7-Step Main Pipeline */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-2">
          {MAIN_PIPELINE.map((step, idx) => {
            const isCurrent = ro.status === step;
            const isDone = currentStepIdx > idx;
            return (
              <div
                key={step}
                className={cn(
                  'rounded-xl border px-3 py-2 text-xs transition-colors',
                  isCurrent
                    ? 'bg-[#EA580C]/10 border-[#EA580C] text-[#9A3412] font-bold'
                    : isDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-semibold'
                      : 'bg-slate-50 border-[#E2E6EC] text-slate-400',
                )}
              >
                <div className="font-mono-tech text-[10px]">0{idx + 1}</div>
                <div className="truncate mt-0.5">{RO_STATUS_META[step].label}</div>
              </div>
            );
          })}
        </div>

        {/* Contextual State Machine Actions (Admin & ServiceAdvisor) */}
        {isAdvisorOrAdminRoDetail(ro) && canManage && (
          <div className="pt-4 border-t border-[#E2E6EC] flex flex-wrap items-center gap-2.5">
            {(ro.status === 'Received' || ro.status === 'Expired') && (
              <>
                <Button size="sm" variant="secondary" onClick={() => setQuoteModalOpen(true)}>
                  <Pencil className="w-3.5 h-3.5" />
                  {ro.lineItems.length > 0 ? 'Sửa Báo giá Nháp' : 'Soạn Báo giá Nháp'}
                </Button>
                <Button
                  size="sm"
                  loading={sendQuoteMutation.isPending}
                  disabled={ro.lineItems.length === 0}
                  onClick={() => sendQuoteMutation.mutate()}
                >
                  <Send className="w-3.5 h-3.5" />
                  Gửi Báo giá (Magic Link)
                </Button>
              </>
            )}

            {ro.status === 'Quoted' && (
              <Button size="sm" onClick={() => setApproveModalOpen(true)}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                Duyệt hộ Khách
              </Button>
            )}

            {ro.status === 'Approved' && (
              <Button size="sm" onClick={() => setAssignBayOpen(true)}>
                <Wrench className="w-3.5 h-3.5" />
                Gán Cầu nâng & Bắt đầu sửa
              </Button>
            )}

            {ro.status === 'InProgress' && (
              <>
                <Button size="sm" variant="secondary" onClick={() => setSuppModalOpen(true)}>
                  <FilePlus2 className="w-3.5 h-3.5" />
                  Lập Báo giá Phát sinh (v2+)
                </Button>

                {ro.quoteRevisions.some((q) => q.isSupplemental && q.status === 'Sent') && (
                  <Button size="sm" onClick={() => setApproveModalOpen(true)}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Duyệt Phát sinh hộ Khách
                  </Button>
                )}

                <Button
                  size="sm"
                  loading={submitQcMutation.isPending}
                  onClick={() => submitQcMutation.mutate()}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Gửi Kiểm tra QC
                </Button>
              </>
            )}

            {ro.status === 'QC' && (
              <Button size="sm" onClick={() => setQcReviewOpen(true)}>
                <ClipboardCheck className="w-3.5 h-3.5" />
                Nghiệm thu QC (Pass / Fail)
              </Button>
            )}

            {ro.status === 'Completed' && (
              <Button size="sm" onClick={() => setCheckoutModalOpen(true)}>
                <Wallet className="w-3.5 h-3.5" />
                Quyết toán Split Payment
              </Button>
            )}

            {ro.status === 'Paid' && (
              <Link to="/app/finance/invoices">
                <Button size="sm" variant="secondary">
                  <ExternalLink className="w-3.5 h-3.5" />
                  Xem Sổ Hóa đơn
                </Button>
              </Link>
            )}

            {(ro.status === 'Received' ||
              ro.status === 'Quoted' ||
              ro.status === 'Approved' ||
              ro.status === 'Expired') && (
              <Button size="sm" variant="outline" onClick={() => setMediaUploadOpen(true)}>
                <Camera className="w-3.5 h-3.5" />
                Tải ảnh MinIO
              </Button>
            )}

            {ro.status === 'InProgress' && (
              <Button size="sm" variant="outline" onClick={() => setMediaUploadOpen(true)}>
                <Camera className="w-3.5 h-3.5" />
                Tải ảnh MinIO
              </Button>
            )}

            {/* AI-RULE-02: Never allow cancelling once InProgress or later */}
            {(ro.status === 'Received' ||
              ro.status === 'Quoted' ||
              ro.status === 'Approved' ||
              ro.status === 'Expired') && (
              <Button size="sm" variant="danger" onClick={() => setCancelModalOpen(true)}>
                <XCircle className="w-3.5 h-3.5" />
                Hủy RO
              </Button>
            )}
          </div>
        )}
      </section>

      {/* =====================================================================
          BRANCH 1: ADMIN & SERVICE ADVISOR VIEW
         ===================================================================== */}
      {isAdvisorOrAdminRoDetail(ro) && (
        <>
          {/* Discount Override Warning (>5%) */}
          {ro.effectiveDiscountPercent > 5 && !ro.discountApprovedByAdminId && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-amber-950">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <div className="font-bold">
                    Chiết khấu hiệu dụng ({ro.effectiveDiscountPercent}%) đang vượt trần 5.00% của
                    Cố vấn Dịch vụ!
                  </div>
                  <div className="text-amber-800 mt-0.5">
                    Cần Chủ Gara (Admin) phê duyệt ngoại lệ trước khi Cố vấn gửi báo giá cho khách.
                  </div>
                </div>
              </div>
              {canOverrideDiscount && (
                <Button size="sm" onClick={() => setDiscountModalOpen(true)}>
                  <ShieldCheck className="w-4 h-4" />
                  Admin Duyệt vượt trần CK
                </Button>
              )}
            </div>
          )}

          {/* Customer & Intake Details Grid */}
          <div className="grid lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F141B]">
                  <User className="w-4 h-4 text-[#EA580C]" />
                  Khách hàng & Tiếp nhận
                </div>
                <Link
                  to={`/app/lookup?plate=${encodeURIComponent(ro.displayPlate)}`}
                  className="text-xs font-semibold text-[#EA580C] hover:underline"
                >
                  Tra cứu bảo hành xe →
                </Link>
              </div>

              <div className="text-sm space-y-2">
                <div className="font-semibold text-slate-900">
                  {ro.customerName}{' '}
                  <span className="font-mono-tech text-xs text-slate-500">
                    ({ro.customerPhone})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <Gauge className="w-3.5 h-3.5 text-slate-400" />
                    ODO: <strong className="font-mono-tech">{formatOdo(ro.intakeOdo)}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Fuel className="w-3.5 h-3.5 text-slate-400" />
                    Nhiên liệu: <strong className="font-mono-tech">{ro.fuelLevelPercent}%</strong>
                  </span>
                  <span>CVDV: {ro.serviceAdvisorName}</span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3 text-xs space-y-1.5">
                  <div>
                    <span className="font-semibold text-slate-700">Triệu chứng khách báo: </span>
                    <span className="text-slate-900">{ro.customerSymptoms}</span>
                  </div>
                  {ro.diagnosticSummary && (
                    <div>
                      <span className="font-semibold text-slate-700">Chẩn đoán xưởng: </span>
                      <span className="text-slate-900">{ro.diagnosticSummary}</span>
                    </div>
                  )}
                  {ro.exteriorConditionNote && (
                    <div className="text-slate-500">Ngoại thất: {ro.exteriorConditionNote}</div>
                  )}
                  {ro.personalBelongingsNote && (
                    <div className="text-slate-500">Tài sản trên xe: {ro.personalBelongingsNote}</div>
                  )}
                </div>
              </div>
            </section>

            {/* MinIO Intake Photos */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2E6EC] pb-3">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F141B]">
                  <Camera className="w-4 h-4 text-[#EA580C]" />
                  Ảnh tiếp nhận MinIO ({ro.intakeMedia.length})
                </div>
                {canManage && (
                  <Button size="sm" variant="outline" onClick={() => setMediaUploadOpen(true)}>
                    + Tải ảnh
                  </Button>
                )}
              </div>

              {ro.intakeMedia.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Chưa có ảnh chụp ngoại thất / đồng hồ ODO khi tiếp nhận xe.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {ro.intakeMedia.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        m.url &&
                        setPreviewImageUrl({
                          url: m.url,
                          title: `${INTAKE_SLOT_LABEL[m.slot]} — ${m.caption || ro.roNumber}`,
                        })
                      }
                      className="group text-left rounded-xl border border-[#E2E6EC] overflow-hidden bg-slate-50 hover:border-[#EA580C] transition-colors cursor-pointer"
                    >
                      <div className="aspect-video bg-slate-200 overflow-hidden">
                        {m.url && (
                          <img
                            src={m.url}
                            alt={INTAKE_SLOT_LABEL[m.slot]}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                        )}
                      </div>
                      <div className="p-2">
                        <div className="text-[11px] font-semibold text-slate-800 truncate">
                          {INTAKE_SLOT_LABEL[m.slot]}
                        </div>
                        {m.caption && (
                          <div className="text-[10px] text-slate-500 truncate">{m.caption}</div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Quote Revisions & Magic Links */}
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0F141B]">
                Các phiên bản Báo giá ({ro.quoteRevisions.length})
              </h3>
            </div>

            {ro.quoteRevisions.length === 0 ? (
              <div className="text-xs text-slate-500">
                Chưa có báo giá nào. Hãy bấm &quot;Soạn Báo giá Nháp&quot; để lập báo giá v1.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-3">
                {ro.quoteRevisions.map((rev) => {
                  const revMeta = QUOTE_REVISION_STATUS_META[rev.status];
                  return (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-[#E2E6EC] bg-slate-50/70 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tech font-bold text-[#0F141B]">
                            Phiên bản v{rev.revisionNumber}
                          </span>
                          {rev.isSupplemental && <Badge tone="orange">Phát sinh</Badge>}
                          <Badge tone={revMeta.tone}>{revMeta.label}</Badge>
                        </div>
                        <div className="text-slate-500 mt-1">
                          {rev.sentAt ? `Gửi lúc ${formatDateTime(rev.sentAt)}` : 'Chưa gửi'}
                          {rev.respondedAt
                            ? ` · Khách phản hồi ${formatDateTime(rev.respondedAt)} (SĐT *${rev.verifiedPhoneLast4})`
                            : ''}
                        </div>
                      </div>

                      {rev.demoMagicLinkPath && (
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              navigator.clipboard.writeText(
                                `${window.location.origin}${rev.demoMagicLinkPath}`,
                              );
                              toast.success('Đã copy Magic Link Demo');
                            }}
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </Button>
                          <Link to={rev.demoMagicLinkPath} target="_blank" rel="noreferrer">
                            <Button size="sm" variant="secondary">
                              <ExternalLink className="w-3.5 h-3.5" />
                              Mở DVI
                            </Button>
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Line Items Table + Financial Summary */}
          <section className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#0F141B]">
                Chi tiết Hạng mục Sửa chữa ({ro.lineItems.length})
              </h3>
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tech">
                <span>
                  Tạm tính: <strong>{formatVnd(ro.subtotalAmount)}</strong>
                </span>
                <span>
                  Chiết khấu ({ro.effectiveDiscountPercent}%):{' '}
                  <strong className="text-amber-700">-{formatVnd(ro.totalDiscountAmount)}</strong>
                </span>
                <span>
                  VAT: <strong>{formatVnd(ro.vatAmount)}</strong>
                </span>
                <span className="text-sm font-bold text-[#EA580C]">
                  Tổng cộng: {formatVnd(ro.grandTotalAmount)}
                </span>
              </div>
            </div>

            {ro.lineItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Chưa có hạng mục nào trong Lệnh sửa chữa này.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4 font-semibold">Hạng mục & Rủi ro DVI</th>
                      <th className="py-3 px-4 font-semibold">Loại / Duyệt</th>
                      <th className="py-3 px-4 font-semibold">Kho / Kỹ thuật</th>
                      <th className="py-3 px-4 font-semibold text-right">SL × Đơn giá</th>
                      {isAdminRoDetail(ro) && (
                        <th className="py-3 px-4 font-semibold text-right text-[#C2410C] bg-orange-50/60">
                          Giá vốn / Hoa hồng
                        </th>
                      )}
                      <th className="py-3 px-4 font-semibold text-right">Thành tiền (VAT)</th>
                      {canReturn && <th className="py-3 px-4 font-semibold text-right">Hoàn kho</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {ro.lineItems.map((item) => {
                      const typeMeta = LINE_TYPE_META[item.lineItemType];
                      const riskMeta = DVI_RISK_META[item.dviRiskLevel];
                      const appMeta = APPROVAL_STATUS_META[item.approvalStatus];
                      const fulMeta = FULFILLMENT_STATUS_META[item.fulfillmentStatus];
                      const laborMeta = LABOR_STATUS_META[item.laborTaskStatus];

                      const canRequestReturnItem =
                        canReturn &&
                        item.lineItemType === 'StockPart' &&
                        item.approvalStatus === 'Approved' &&
                        (ro.status === 'Approved' || ro.status === 'InProgress') &&
                        (item.fulfillmentStatus === 'Reserved' ||
                          item.fulfillmentStatus === 'Shortage' ||
                          item.fulfillmentStatus === 'Issued');

                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge tone={riskMeta.tone}>{riskMeta.label}</Badge>
                              {item.isMandatory && <Badge tone="slate">Bắt buộc</Badge>}
                            </div>
                            <div className="font-semibold text-slate-900 mt-1">{item.itemName}</div>
                            <div className="font-mono-tech text-[11px] text-slate-500">
                              {item.itemCode}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <Badge tone={typeMeta.tone}>{typeMeta.label}</Badge>
                              <Badge tone={appMeta.tone}>{appMeta.label}</Badge>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                            {item.lineItemType === 'Labor' ? (
                              <div className="space-y-1">
                                <Badge tone={laborMeta.tone}>{laborMeta.label}</Badge>
                                <div className="text-slate-600">
                                  {item.technicianName || 'Chưa gán KTV'}
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <Badge tone={fulMeta.tone}>{fulMeta.label}</Badge>
                                {item.supplierName && (
                                  <div className="text-slate-500">{item.supplierName}</div>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono-tech text-xs whitespace-nowrap">
                            <div>
                              {formatNumber(item.quantity)} {item.unit} ×{' '}
                              {formatVnd(item.unitPriceSnapshot)}
                            </div>
                            {item.discountAmount > 0 && (
                              <div className="text-amber-700">
                                CK {item.discountPercent}% (-{formatVnd(item.discountAmount)})
                              </div>
                            )}
                          </td>

                          {isAdminRoDetail(ro) && (
                            <td className="py-3.5 px-4 text-right font-mono-tech text-xs bg-orange-50/40 whitespace-nowrap">
                              {hasAdminLineCosts(item) ? (
                                item.lineItemType === 'Labor' ? (
                                  <span className="text-[#C2410C] font-semibold">
                                    HH {item.commissionPercentSnapshot}%:{' '}
                                    {formatVnd(item.commissionAmountSnapshot)}
                                  </span>
                                ) : (
                                  <div>
                                    <div className="text-[#C2410C] font-bold">
                                      Vốn: {formatVnd(item.unitCostSnapshot)}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      Dự kiến: {formatVnd(item.estimatedUnitCost)}
                                    </div>
                                  </div>
                                )
                              ) : (
                                '—'
                              )}
                            </td>
                          )}

                          <td className="py-3.5 px-4 text-right font-mono-tech whitespace-nowrap">
                            <div className="font-bold text-slate-900">
                              {formatVnd(item.totalAmount)}
                            </div>
                            <div className="text-[11px] text-slate-400">VAT {item.vatRate}%</div>
                          </td>

                          {canReturn && (
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              {canRequestReturnItem ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setReturnItem(item)}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  Hoàn kho
                                </Button>
                              ) : (
                                <span className="text-xs text-slate-300">—</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* =====================================================================
          BRANCH 2: WAREHOUSE KEEPER VIEW (Zero Selling Prices)
         ===================================================================== */}
      {isWarehouseRoDetail(ro) && (
        <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#0F141B]">
                Danh sách Phụ tùng Xuất kho & Mua ngoài — {ro.roNumber}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cố vấn: {ro.serviceAdvisorName} · Tiếp nhận: {formatDateTime(ro.receivedAt)}
              </p>
            </div>
          </div>

          <WarehouseRoFulfillmentPanel
            roId={ro.id}
            roNumber={ro.roNumber}
            parts={ro.parts}
            canFulfill={canFulfill}
          />
        </section>
      )}

      {/* =====================================================================
          BRANCH 3: TECHNICIAN VIEW (100% Zero Monetary Values)
         ===================================================================== */}
      {isTechnicianRoDetail(ro) && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-3">
            <h3 className="font-display text-sm font-bold text-[#0F141B]">
              Thông tin Kỹ thuật & Triệu chứng Xe
            </h3>
            <div className="text-xs text-slate-700 space-y-1.5">
              <div>
                <strong>ODO tiếp nhận:</strong>{' '}
                <span className="font-mono-tech">{formatOdo(ro.intakeOdo)}</span>
              </div>
              <div>
                <strong>Triệu chứng:</strong> {ro.customerSymptoms}
              </div>
              {ro.diagnosticSummary && (
                <div>
                  <strong>Chẩn đoán:</strong> {ro.diagnosticSummary}
                </div>
              )}
              {ro.qcNote && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-red-800">
                  <strong>Ghi chú QC:</strong> {ro.qcNote}
                </div>
              )}
            </div>
          </section>

          <div className="grid lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0F141B]">
                Đầu việc Kỹ thuật ({ro.laborTasks.length})
              </h3>
              <div className="space-y-2.5">
                {ro.laborTasks.map((t) => {
                  const lm = LABOR_STATUS_META[t.laborTaskStatus];
                  const rm = DVI_RISK_META[t.dviRiskLevel];
                  const isAssignedToMe = user?.role === 'Admin' || t.technicianId === user?.id;
                  const canStartTask =
                    isAssignedToMe &&
                    ro.status === 'InProgress' &&
                    (t.laborTaskStatus === 'Assigned' || t.laborTaskStatus === 'Rework');
                  const canCompleteTask =
                    isAssignedToMe &&
                    ro.status === 'InProgress' &&
                    t.laborTaskStatus === 'InProgress';
                  const isBusy = pendingTaskId === t.id;

                  return (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[#E2E6EC] p-3.5 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={rm.tone}>{rm.label}</Badge>
                        <Badge tone={lm.tone}>{lm.label}</Badge>
                      </div>
                      <div className="font-semibold text-sm text-slate-900">{t.itemName}</div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-slate-500">
                          {t.itemCode} · Thợ: {t.technicianName || '—'}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {canStartTask && (
                            <Button
                              size="sm"
                              variant="primary"
                              loading={isBusy}
                              disabled={pendingTaskId !== null && !isBusy}
                              onClick={() => startTaskMutation.mutate(t.id)}
                            >
                              <Play className="w-3 h-3" />
                              Bắt đầu
                            </Button>
                          )}
                          {canCompleteTask && (
                            <Button
                              size="sm"
                              variant="secondary"
                              loading={isBusy}
                              disabled={pendingTaskId !== null && !isBusy}
                              onClick={() => completeTaskMutation.mutate(t.id)}
                              className="bg-emerald-600 hover:bg-emerald-700 border-emerald-600 text-white"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              Hoàn thành
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0F141B]">
                <Package className="w-4 h-4 text-[#EA580C]" />
                Phụ tùng lắp kèm ({ro.partsToInstall.length})
              </div>
              <div className="space-y-2.5">
                {ro.partsToInstall.map((p) => {
                  const fm = FULFILLMENT_STATUS_META[p.fulfillmentStatus];
                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-[#E2E6EC] bg-slate-50 p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{p.itemName}</div>
                        <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>{p.sku}</span>
                          <span>· SL: {formatNumber(p.quantity)} {p.unit}</span>
                          {p.shelfLocation && (
                            <span className="inline-flex items-center gap-0.5 text-slate-700 font-semibold">
                              <MapPin className="w-3 h-3" />
                              {p.shelfLocation}
                            </span>
                          )}
                        </div>
                      </div>
                      <Badge tone={fm.tone}>{fm.label}</Badge>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Modals for Admin & ServiceAdvisor */}
      {isAdvisorOrAdminRoDetail(ro) && (
        <>
          <QuoteDraftBuilderModal
            open={quoteModalOpen}
            ro={ro}
            onClose={() => setQuoteModalOpen(false)}
          />
          <SupplementalQuoteModal
            open={suppModalOpen}
            ro={ro}
            onClose={() => setSuppModalOpen(false)}
            onSentSuccess={(res) => setSentQuoteResult(res)}
          />
          <RoMediaUploadModal
            open={mediaUploadOpen}
            roId={ro.id}
            roNumber={ro.roNumber}
            onClose={() => setMediaUploadOpen(false)}
          />
          <SendQuoteSuccessModal
            result={sentQuoteResult}
            onClose={() => setSentQuoteResult(null)}
          />
          <ApproveByAdvisorModal
            open={approveModalOpen}
            roId={ro.id}
            roNumber={ro.roNumber}
            activeRevision={
              ro.quoteRevisions.find((q) => q.status === 'Sent') ?? ro.quoteRevisions[0] ?? null
            }
            lineItems={ro.lineItems}
            onClose={() => setApproveModalOpen(false)}
          />
          <AssignBayModal
            open={assignBayOpen}
            roId={ro.id}
            roNumber={ro.roNumber}
            onClose={() => setAssignBayOpen(false)}
          />
          <QcReviewModal
            open={qcReviewOpen}
            roId={ro.id}
            roNumber={ro.roNumber}
            laborItems={ro.lineItems.filter(
              (x) => x.lineItemType === 'Labor' && x.approvalStatus === 'Approved',
            )}
            onClose={() => setQcReviewOpen(false)}
          />
          <CancelRoModal
            open={cancelModalOpen}
            roId={ro.id}
            roNumber={ro.roNumber}
            isApproved={ro.status === 'Approved'}
            onClose={() => setCancelModalOpen(false)}
          />
          <DiscountOverrideModal
            open={discountModalOpen}
            roId={ro.id}
            roNumber={ro.roNumber}
            effectiveDiscountPercent={ro.effectiveDiscountPercent}
            onClose={() => setDiscountModalOpen(false)}
          />
          <RequestPartReturnModal
            roId={ro.id}
            item={returnItem}
            onClose={() => setReturnItem(null)}
          />
          <SplitPaymentCheckoutModal
            open={checkoutModalOpen}
            roId={ro.id}
            roNumber={ro.roNumber}
            displayPlate={ro.displayPlate}
            customerId={ro.customerId}
            customerName={ro.customerName}
            grandTotalAmount={ro.grandTotalAmount}
            onClose={() => setCheckoutModalOpen(false)}
          />
        </>
      )}

      {/* Image Lightbox Modal */}
      <Modal
        open={Boolean(previewImageUrl)}
        onClose={() => setPreviewImageUrl(null)}
        title={previewImageUrl?.title ?? 'Xem ảnh'}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setPreviewImageUrl(null)}>
            Đóng
          </Button>
        }
      >
        {previewImageUrl && (
          <div className="flex justify-center bg-slate-100 rounded-xl p-2">
            <img
              src={previewImageUrl.url}
              alt={previewImageUrl.title}
              className="max-h-[65vh] rounded-lg object-contain"
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
