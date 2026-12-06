import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type {
  DviApproveResponseDto,
  DviDeclineResponseDto,
  DviQuoteLineItemDto,
  DviQuoteViewDto,
  DviRiskLevel,
  IntakeMediaSlot,
} from '@/shared/types/api';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatNumber, formatOdo, formatVnd } from '@/shared/utils/format';
import { calculateQuoteTotalsPreview } from '@/shared/utils/pricing';
import { DviLineItemCard } from './DviLineItemCard';
import {
  DviApiError,
  approveDviQuote,
  declineDviQuote,
  fetchDviQuote,
} from './dviApi';

const INTAKE_SLOT_VI: Record<IntakeMediaSlot, string> = {
  FrontLeft: 'Trước trái',
  FrontRight: 'Trước phải',
  RearLeft: 'Sau trái',
  RearRight: 'Sau phải',
  OdoCluster: 'Đồng hồ ODO',
  DamageExtra: 'Vị trí bổ sung',
};

const RISK_SECTION_META: Record<
  DviRiskLevel,
  {
    title: string;
    subtitle: string;
    dotClass: string;
    headerClass: string;
    badgeClass: string;
  }
> = {
  Red: {
    title: 'RED — Nguy hiểm / Cần làm ngay',
    subtitle: 'Ảnh hưởng trực tiếp tới an toàn vận hành của xe.',
    dotClass: 'bg-red-600',
    headerClass: 'bg-red-50 border-red-200 text-red-950',
    badgeClass: 'bg-red-600 text-white',
  },
  Yellow: {
    title: 'YELLOW — Lưu ý / Nên làm sớm',
    subtitle: 'Hao mòn gần ngưỡng bảo dưỡng — Quý khách có thể tự chọn hoặc bỏ chọn.',
    dotClass: 'bg-amber-500',
    headerClass: 'bg-amber-50 border-amber-200 text-amber-950',
    badgeClass: 'bg-amber-500 text-white',
  },
  Green: {
    title: 'GREEN — Đạt chuẩn / Kiểm tra miễn phí',
    subtitle: 'Các hạng mục đạt chuẩn hoặc kiểm tra chăm sóc miễn phí từ Gara.',
    dotClass: 'bg-emerald-600',
    headerClass: 'bg-emerald-50 border-emerald-200 text-emerald-950',
    badgeClass: 'bg-emerald-600 text-white',
  },
};

function generateClientUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dvi-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export default function DviPortalApp() {
  const { token } = useParams<{ token: string }>();

  const [quote, setQuote] = useState<DviQuoteViewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [phoneLast4, setPhoneLast4] = useState('');
  const [customerFeedback, setCustomerFeedback] = useState('');
  const [declineReason, setDeclineReason] = useState('');
  const [declineBoxOpen, setDeclineBoxOpen] = useState(false);

  const [submittingAction, setSubmittingAction] = useState<'approve' | 'decline' | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [approveResult, setApproveResult] = useState<DviApproveResponseDto | null>(null);
  const [declineResult, setDeclineResult] = useState<DviDeclineResponseDto | null>(null);

  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  const confirmSectionRef = useRef<HTMLElement | null>(null);
  const idempotencyRef = useRef<{ signature: string; key: string } | null>(null);

  const loadQuote = useCallback(async () => {
    if (!token) {
      setLoadError('Đường dẫn báo giá không hợp lệ.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchDviQuote(token);
      setQuote(data);
      const initialSelected = data.lineItems
        .filter((item) => item.isMandatory || item.approvalStatus !== 'Declined')
        .map((item) => item.id);
      setSelectedIds(initialSelected);
    } catch (err) {
      setLoadError(
        err instanceof DviApiError
          ? err.message
          : 'Không thể tải báo giá khám xe. Vui lòng thử lại.',
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadQuote();
  }, [loadQuote]);

  useEffect(() => {
    if (!lightbox) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handleToggleItem = useCallback(
    (itemId: string) => {
      if (!quote || !quote.canRespond || approveResult || declineResult) return;
      const target = quote.lineItems.find((x) => x.id === itemId);
      if (!target || target.isMandatory) return;

      setSubmitError(null);
      setSelectedIds((prev) =>
        prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId],
      );
    },
    [quote, approveResult, declineResult],
  );

  const selectedLines = useMemo(() => {
    if (!quote) return [];
    return quote.lineItems.filter((item) => item.isMandatory || selectedSet.has(item.id));
  }, [quote, selectedSet]);

  const liveTotals = useMemo(() => {
    if (!quote) {
      return calculateQuoteTotalsPreview([], 0);
    }
    return calculateQuoteTotalsPreview(
      selectedLines.map((l) => ({
        quantity: l.quantity,
        unitPrice: l.unitPriceSnapshot,
        discountPercent: l.discountPercent,
        vatRate: l.vatRate,
      })),
      quote.orderDiscountPercent,
    );
  }, [quote, selectedLines]);

  const getStableIdempotencyKey = useCallback((signature: string) => {
    if (idempotencyRef.current && idempotencyRef.current.signature === signature) {
      return idempotencyRef.current.key;
    }
    const nextKey = generateClientUuid();
    idempotencyRef.current = { signature, key: nextKey };
    return nextKey;
  }, []);

  const canCustomerRespond = Boolean(
    quote && quote.canRespond && !approveResult && !declineResult,
  );

  const normalizedPhoneLast4 = phoneLast4.replace(/\D/g, '').slice(0, 4);

  async function handleApproveSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !quote || !canCustomerRespond || submittingAction) return;

    if (normalizedPhoneLast4.length !== 4) {
      setSubmitError('Vui lòng nhập đủ 4 chữ số cuối số điện thoại chủ xe để xác thực.');
      return;
    }
    if (selectedLines.length === 0) {
      setSubmitError('Vui lòng chọn ít nhất 1 hạng mục hoặc chọn "Từ chối toàn bộ báo giá".');
      return;
    }

    const orderedIds = selectedLines.map((x) => x.id);
    const idempotencyKey = getStableIdempotencyKey(
      `approve:${token}:${normalizedPhoneLast4}:${orderedIds.join(',')}`,
    );

    setSubmittingAction('approve');
    setSubmitError(null);
    try {
      const res = await approveDviQuote(
        token,
        {
          phoneLast4: normalizedPhoneLast4,
          selectedLineItemIds: orderedIds,
          customerFeedback: customerFeedback.trim() || null,
        },
        idempotencyKey,
      );
      setApproveResult(res);
    } catch (err) {
      setSubmitError(
        err instanceof DviApiError ? err.message : 'Xác nhận thất bại. Vui lòng thử lại.',
      );
    } finally {
      setSubmittingAction(null);
    }
  }

  async function handleDeclineSubmit() {
    if (!token || !quote || !canCustomerRespond || submittingAction) return;

    if (normalizedPhoneLast4.length !== 4) {
      setSubmitError('Vui lòng nhập đủ 4 chữ số cuối số điện thoại chủ xe để xác thực từ chối.');
      return;
    }

    const idempotencyKey = getStableIdempotencyKey(
      `decline:${token}:${normalizedPhoneLast4}:${declineReason.trim()}`,
    );

    setSubmittingAction('decline');
    setSubmitError(null);
    try {
      const res = await declineDviQuote(
        token,
        {
          phoneLast4: normalizedPhoneLast4,
          reason: declineReason.trim() || null,
        },
        idempotencyKey,
      );
      setDeclineResult(res);
      setDeclineBoxOpen(false);
    } catch (err) {
      setSubmitError(
        err instanceof DviApiError ? err.message : 'Gửi phản hồi thất bại. Vui lòng thử lại.',
      );
    } finally {
      setSubmittingAction(null);
    }
  }

  function renderRiskSection(level: DviRiskLevel, items: DviQuoteLineItemDto[]) {
    if (items.length === 0) return null;
    const meta = RISK_SECTION_META[level];
    return (
      <section key={level} className="space-y-3">
        <div className={cn('rounded-2xl border px-4 py-3', meta.headerClass)}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={cn('h-2.5 w-2.5 rounded-full shrink-0', meta.dotClass)} />
              <h2 className="font-display text-sm sm:text-base font-bold">{meta.title}</h2>
            </div>
            <span
              className={cn(
                'inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                meta.badgeClass,
              )}
            >
              {items.length} mục
            </span>
          </div>
          <p className="text-xs opacity-85 mt-1">{meta.subtitle}</p>
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <DviLineItemCard
              key={item.id}
              item={item}
              canEdit={canCustomerRespond}
              isSelected={item.isMandatory || selectedSet.has(item.id)}
              onToggle={handleToggleItem}
              onOpenImage={(url, title) => setLightbox({ url, title })}
            />
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className={cn('min-h-screen bg-[#F4F5F7] text-[#111827] flex flex-col', canCustomerRespond && 'pb-28')}>
      {/* Sticky Mobile-First Header */}
      <header className="sticky top-0 z-30 bg-[#0F141B] text-white border-b border-white/10 px-4 py-3 shadow-sm">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#EA580C] flex items-center justify-center shadow-sm shrink-0">
              <svg
                className="w-5 h-5 text-white"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-sm tracking-tight truncate">
                  GARAGEFLOW DVI
                </span>
                {quote && (
                  <span className="font-mono-tech text-[11px] rounded bg-white/10 px-1.5 py-0.5 text-slate-200">
                    {quote.roNumber}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {quote?.isSupplemental
                  ? `Báo giá phát sinh (Lần v${quote.revisionNumber})`
                  : 'Cổng Duyệt Báo Giá Khám Xe Trực Tuyến'}
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-medium text-emerald-300 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            4G Light
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-5">
        <div className="max-w-xl mx-auto space-y-5">
          {loading && (
            <div className="space-y-4">
              <div className="h-44 rounded-2xl bg-white border border-[#E2E6EC] p-5 animate-pulse" />
              <div className="h-32 rounded-2xl bg-white border border-[#E2E6EC] p-5 animate-pulse" />
              <div className="h-36 rounded-2xl bg-white border border-[#E2E6EC] p-5 animate-pulse" />
            </div>
          )}

          {!loading && loadError && (
            <section className="rounded-2xl bg-white border border-red-200 p-6 text-center space-y-4 shadow-xs">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v4m0 4h.01" strokeLinecap="round" />
                </svg>
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-[#0F141B]">
                  Không thể mở báo giá
                </h1>
                <p className="text-sm text-slate-600 mt-1.5">{loadError}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => void loadQuote()}
                  className="rounded-xl bg-[#0F141B] text-white px-4 py-2 text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  Thử tải lại
                </button>
                <Link
                  to="/login"
                  className="rounded-xl border border-[#E2E6EC] bg-white text-slate-700 px-4 py-2 text-xs font-semibold hover:bg-slate-50"
                >
                  Về trang Xưởng
                </Link>
              </div>
            </section>
          )}

          {!loading && quote && (
            <>
              {/* Post-Submit Confirmation Banners */}
              {approveResult && (
                <section className="rounded-2xl bg-white border-2 border-emerald-500 p-5 shadow-sm space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="font-display text-lg font-bold text-[#0F141B]">
                          Đã xác nhận lệnh sửa chữa!
                        </h1>
                        {approveResult.isIdempotentReplay && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            Đã ghi nhận trước đó
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Lệnh <strong className="font-mono-tech">{approveResult.roNumber}</strong> ·{' '}
                        {approveResult.approvedLineCount} hạng mục đồng ý ·{' '}
                        {approveResult.declinedLineCount} từ chối · Lúc{' '}
                        {formatDateTime(approveResult.respondedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between">
                    <span className="text-xs font-medium text-emerald-900">
                      Tổng giá trị đã chốt (gồm VAT)
                    </span>
                    <span className="font-mono-tech text-lg font-bold text-emerald-800">
                      {formatVnd(approveResult.grandTotalAmount)}
                    </span>
                  </div>

                  {approveResult.shortageLineCount > 0 && (
                    <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs text-amber-950 leading-relaxed">
                      <strong>Thông báo kho phụ tùng:</strong> Có{' '}
                      <strong>{approveResult.shortageLineCount}</strong> phụ tùng vừa chạm ngưỡng hết
                      tồn tại thời điểm xác nhận. Lệnh sửa chữa của Quý khách vẫn được giữ chỗ ưu
                      tiên và Thủ kho đang tiến hành nhập bổ sung ngay.
                    </div>
                  )}

                  {approveResult.lines && approveResult.lines.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Chi tiết trạng thái từng hạng mục
                      </div>
                      {approveResult.lines.map((line) => (
                        <div
                          key={line.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate">
                              {line.itemName}
                            </div>
                            <div className="font-mono-tech text-[11px] text-slate-500">
                              {line.itemCode} ·{' '}
                              {line.approvalStatus === 'Approved'
                                ? line.fulfillmentStatus === 'Shortage'
                                  ? 'Đã duyệt (Chờ bổ sung kho)'
                                  : 'Đã duyệt'
                                : 'Đã bỏ qua'}
                            </div>
                          </div>
                          <span className="font-mono-tech font-semibold text-slate-800 shrink-0">
                            {formatVnd(line.totalAmount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {declineResult && (
                <section className="rounded-2xl bg-white border-2 border-slate-400 p-5 shadow-sm space-y-2">
                  <h1 className="font-display text-lg font-bold text-[#0F141B]">
                    Đã ghi nhận từ chối báo giá v{declineResult.revisionNumber}
                  </h1>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Cố vấn Dịch vụ đã nhận được phản hồi cho lệnh{' '}
                    <strong className="font-mono-tech">{declineResult.roNumber}</strong> lúc{' '}
                    {formatDateTime(declineResult.respondedAt)}.
                    {declineResult.isSupplemental
                      ? ' Các hạng mục báo giá chính vẫn tiếp tục được thực hiện bình thường.'
                      : ' Xưởng sẽ liên hệ hỗ trợ Quý khách bàn giao xe.'}
                  </p>
                </section>
              )}

              {/* Read-Only / Expired Banner */}
              {!approveResult && !declineResult && !quote.canRespond && (
                <section
                  className={cn(
                    'rounded-2xl border p-4 text-xs leading-relaxed',
                    quote.isExpired || quote.quoteStatus === 'Expired'
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-sky-50 border-sky-200 text-sky-950',
                  )}
                >
                  <div className="font-display text-sm font-bold">
                    {quote.isExpired || quote.quoteStatus === 'Expired'
                      ? 'Báo giá này đã hết hiệu lực (quá 7 ngày)'
                      : quote.quoteStatus === 'Approved'
                        ? 'Báo giá này đã được xác nhận duyệt'
                        : quote.quoteStatus === 'Declined'
                          ? 'Báo giá này đã được từ chối'
                          : 'Báo giá đang ở chế độ chỉ xem'}
                  </div>
                  <div className="mt-1">
                    Trạng thái lệnh: <strong>{quote.repairOrderStatus}</strong>
                    {quote.respondedAt
                      ? ` · Phản hồi lúc ${formatDateTime(quote.respondedAt)}`
                      : ''}
                    . Nếu cần điều chỉnh, vui lòng liên hệ trực tiếp Cố vấn Dịch vụ của Gara.
                  </div>
                </section>
              )}

              {/* Vehicle & Intake Summary Card */}
              <section className="bg-white rounded-2xl border border-[#E2E6EC] p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-lg border-2 border-[#0F141B] bg-white px-3 py-1 font-mono-tech text-base font-bold tracking-wider text-[#0F141B]">
                      <span className="h-2 w-2 rounded-full bg-[#EA580C]" />
                      {quote.displayPlate}
                    </div>
                    <h1 className="font-display text-lg font-bold text-[#0F141B] mt-2.5">
                      {quote.brand} {quote.model}{' '}
                      {quote.modelYear ? `(${quote.modelYear})` : ''}
                      {quote.color ? ` · ${quote.color}` : ''}
                    </h1>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Chủ xe: <strong className="text-slate-900">{quote.customerName}</strong> · SĐT:{' '}
                      <span className="font-mono-tech font-semibold text-slate-800">
                        {quote.maskedCustomerPhone}
                      </span>
                    </p>
                  </div>

                  <div className="text-right text-xs">
                    {quote.isSupplemental ? (
                      <span className="inline-flex items-center rounded-lg bg-orange-50 border border-orange-200 px-2.5 py-1 font-semibold text-[#C2410C]">
                        Phát sinh v{quote.revisionNumber}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 font-semibold text-slate-700">
                        Báo giá v{quote.revisionNumber}
                      </span>
                    )}
                    {quote.expiresAt && (
                      <div className="text-[11px] text-slate-500 mt-1.5">
                        Hạn duyệt: {formatDateTime(quote.expiresAt)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Telemetry Strip: ODO + Fuel */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3">
                    <div className="text-[11px] text-slate-500">Công-tơ-mét tiếp nhận</div>
                    <div className="font-mono-tech text-sm font-bold text-[#0F141B] mt-0.5">
                      {formatOdo(quote.intakeOdo)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Mức nhiên liệu</span>
                      <span className="font-mono-tech font-bold text-[#0F141B]">
                        {quote.fuelLevelPercent}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#EA580C]"
                        style={{
                          width: `${Math.min(100, Math.max(0, quote.fuelLevelPercent))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Symptoms & Diagnostic Summary */}
                <div className="space-y-2 text-xs text-slate-700">
                  <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3">
                    <div className="font-semibold text-slate-900">Yêu cầu / Triệu chứng khách báo</div>
                    <p className="mt-0.5 text-slate-600">{quote.customerSymptoms}</p>
                  </div>
                  {quote.diagnosticSummary && (
                    <div className="rounded-xl bg-orange-50/70 border border-orange-200 p-3">
                      <div className="font-semibold text-[#9A3412]">Kết luận chẩn đoán kỹ thuật</div>
                      <p className="mt-0.5 text-slate-800">{quote.diagnosticSummary}</p>
                    </div>
                  )}
                  {quote.exteriorConditionNote && (
                    <div className="text-[11px] text-slate-500 px-1">
                      <strong>Tình trạng ngoại thất lúc nhận:</strong> {quote.exteriorConditionNote}
                    </div>
                  )}
                </div>

                {/* 4-Angle Intake Photos */}
                {quote.intakeMedia && quote.intakeMedia.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        Ảnh tiếp nhận xe thực tế ({quote.intakeMedia.length} ảnh)
                      </span>
                      <span className="text-[11px] text-slate-400">Chạm vào ảnh để phóng to</span>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {quote.intakeMedia.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            m.url &&
                            setLightbox({
                              url: m.url,
                              title: `${INTAKE_SLOT_VI[m.slot]} — ${m.caption || quote.displayPlate}`,
                            })
                          }
                          className="group rounded-xl border border-[#E2E6EC] bg-slate-50 overflow-hidden text-left hover:border-[#EA580C] transition-colors cursor-pointer"
                        >
                          <div className="aspect-video bg-slate-200">
                            {m.url && (
                              <img
                                src={m.url}
                                alt={INTAKE_SLOT_VI[m.slot]}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                            )}
                          </div>
                          <div className="px-2 py-1.5 text-[10px] font-semibold text-slate-700 truncate">
                            {INTAKE_SLOT_VI[m.slot]}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Traffic-Light Line Item Sections */}
              <div className="space-y-6">
                {renderRiskSection('Red', quote.groups?.red ?? [])}
                {renderRiskSection('Yellow', quote.groups?.yellow ?? [])}
                {renderRiskSection('Green', quote.groups?.green ?? [])}
              </div>

              {/* Price Breakdown Summary Card */}
              <section className="bg-white rounded-2xl border border-[#E2E6EC] p-4 sm:p-5 shadow-xs space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Hạng mục đang chọn</span>
                  <span className="font-mono-tech font-semibold text-slate-800">
                    {selectedLines.length} / {quote.lineItems.length} mục
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Tạm tính trước thuế</span>
                  <span className="font-mono-tech font-semibold">
                    {formatVnd(liveTotals.subtotalAmount)}
                  </span>
                </div>
                {(liveTotals.totalDiscountAmount > 0 || quote.orderDiscountPercent > 0) && (
                  <div className="flex items-center justify-between text-xs text-emerald-700">
                    <span>
                      Chiết khấu{' '}
                      {quote.orderDiscountPercent > 0
                        ? `(Đơn ${quote.orderDiscountPercent}%)`
                        : ''}
                    </span>
                    <span className="font-mono-tech font-semibold">
                      -{formatVnd(liveTotals.totalDiscountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Thuế VAT</span>
                  <span className="font-mono-tech font-semibold">
                    {formatVnd(liveTotals.vatAmount)}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-[#E2E6EC] flex items-center justify-between">
                  <span className="font-display font-bold text-[#0F141B]">
                    Tổng thanh toán dự kiến
                  </span>
                  <span
                    data-testid="dvi-live-grand-total"
                    className="font-mono-tech text-xl font-bold text-[#EA580C]"
                  >
                    {formatVnd(liveTotals.grandTotalAmount)}
                  </span>
                </div>
              </section>

              {/* Customer Verification & Confirmation Card */}
              {canCustomerRespond && (
                <section
                  ref={confirmSectionRef}
                  className="bg-white rounded-2xl border-2 border-[#0F141B]/15 p-4 sm:p-5 shadow-sm space-y-4"
                >
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0F141B]">
                      Xác nhận duyệt báo giá qua SĐT chủ xe
                    </h2>
                    <p className="text-xs text-slate-600 mt-1">
                      Vui lòng nhập đúng <strong>4 chữ số cuối</strong> của số điện thoại{' '}
                      <span className="font-mono-tech font-semibold text-slate-900">
                        {quote.maskedCustomerPhone}
                      </span>{' '}
                      để xác nhận phương án sửa chữa.
                    </p>
                  </div>

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700"
                    >
                      {submitError}
                    </div>
                  )}

                  <form onSubmit={handleApproveSubmit} className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="dvi-phone-last4"
                        className="block text-xs font-semibold text-slate-800 mb-1.5"
                      >
                        4 số cuối SĐT chủ xe <span className="text-red-500">*</span>
                      </label>
                      <input
                        id="dvi-phone-last4"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        autoComplete="off"
                        value={phoneLast4}
                        onChange={(e) => {
                          setSubmitError(null);
                          setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4));
                        }}
                        placeholder="Ví dụ: 5678"
                        className="w-full h-12 rounded-xl border border-[#CBD5E1] bg-white px-4 font-mono-tech text-lg font-bold tracking-[0.35em] text-center text-[#0F141B] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="dvi-customer-feedback"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Ghi chú cho Cố vấn Dịch vụ (tùy chọn)
                      </label>
                      <textarea
                        id="dvi-customer-feedback"
                        rows={2}
                        value={customerFeedback}
                        onChange={(e) => setCustomerFeedback(e.target.value)}
                        placeholder="Ví dụ: Giữ lại phụ tùng cũ cho anh xem lúc nhận xe..."
                        className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-xs text-[#0F141B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#EA580C]/25 focus:border-[#EA580C]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingAction !== null || selectedLines.length === 0}
                      className="w-full h-12 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-50 text-white font-display font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {submittingAction === 'approve' ? (
                        <>
                          <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                          Đang xác nhận lệnh sửa chữa...
                        </>
                      ) : (
                        <>
                          Xác nhận sửa chữa ({formatVnd(liveTotals.grandTotalAmount)})
                        </>
                      )}
                    </button>
                  </form>

                  {/* Decline Option */}
                  <div className="pt-2 border-t border-[#E2E6EC]">
                    {!declineBoxOpen ? (
                      <button
                        type="button"
                        onClick={() => setDeclineBoxOpen(true)}
                        className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        Tôi muốn từ chối toàn bộ báo giá này
                      </button>
                    ) : (
                      <div className="rounded-xl bg-red-50/70 border border-red-200 p-3.5 space-y-2.5">
                        <div className="text-xs font-semibold text-red-900">
                          Xác nhận từ chối toàn bộ báo giá v{quote.revisionNumber}
                        </div>
                        <input
                          type="text"
                          value={declineReason}
                          onChange={(e) => setDeclineReason(e.target.value)}
                          placeholder="Lý do từ chối (tùy chọn)..."
                          className="w-full h-9 rounded-lg border border-red-200 bg-white px-3 text-xs text-slate-900"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDeclineBoxOpen(false)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                          >
                            Quay lại
                          </button>
                          <button
                            type="button"
                            disabled={submittingAction !== null}
                            onClick={() => void handleDeclineSubmit()}
                            className="rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            {submittingAction === 'decline'
                              ? 'Đang gửi...'
                              : 'Xác nhận từ chối'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500 px-1 pb-2">
                <span>GarageFlow Vertical ERP · Bảo mật Magic Link 256-bit</span>
                <Link
                  to="/login"
                  className="font-medium text-[#EA580C] hover:text-[#C2410C] transition-colors"
                >
                  Đăng nhập Xưởng →
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Sticky Mobile Bottom Totals & Action Bar */}
      {canCustomerRespond && quote && (
        <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E2E6EC] px-4 py-3 shadow-[0_-8px_24px_rgba(15,20,27,0.08)]">
          <div className="max-w-xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">
                Đã chọn {selectedLines.length}/{quote.lineItems.length} mục (gồm VAT)
              </div>
              <div
                data-testid="dvi-sticky-total"
                className="font-mono-tech text-lg sm:text-xl font-bold text-[#0F141B] leading-tight"
              >
                {formatVnd(liveTotals.grandTotalAmount)}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                confirmSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
              className="shrink-0 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-display font-bold shadow-xs transition-colors cursor-pointer"
            >
              Tiếp tục duyệt ({formatNumber(selectedLines.length)})
            </button>
          </div>
        </div>
      )}

      {/* Lightweight Built-in Image Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
        >
          <div
            className="w-full max-w-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 text-white">
              <div className="text-sm font-semibold truncate">{lightbox.title}</div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="h-9 w-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Đóng ảnh"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden bg-black/50 border border-white/10 flex items-center justify-center">
              <img
                src={lightbox.url}
                alt={lightbox.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
