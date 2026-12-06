import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type {
  AdminRoLineItemDto,
  AdvisorRoLineItemDto,
  RoQuoteRevisionDto,
  SendQuoteResponseDto,
} from '@/shared/types/api';
import { Badge, Button, Modal } from '@/shared/ui';
import { formatDateTime, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { requestPartReturn } from '../inventory/inventoryApi';
import { getServiceBays } from '../workshop/workshopApi';
import {
  approveByAdvisor,
  approveDiscountOverride,
  assignBayAndStart,
  cancelRepairOrder,
  qcReview,
} from './repairOrdersApi';

// -----------------------------------------------------------------------------
// 1. Send Quote Magic Link Success Modal
// -----------------------------------------------------------------------------
export function SendQuoteSuccessModal({
  result,
  onClose,
}: {
  result: SendQuoteResponseDto | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const fullUrl = `${window.location.origin}${result.magicLinkPath}`;

  function handleCopy() {
    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopied(true);
      toast.success('Đã sao chép Magic Link gửi khách hàng');
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <Modal
      open={Boolean(result)}
      onClose={onClose}
      title={`Đã phát hành Báo giá v${result.revisionNumber} — ${result.roNumber}`}
      subtitle="Token gốc chỉ hiển thị 1 lần lúc phát hành (DB chỉ lưu mã băm SHA-256)"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Link to={result.magicLinkPath} target="_blank" rel="noreferrer">
            <Button>
              <ExternalLink className="w-4 h-4" />
              Mở thử DVI Portal
            </Button>
          </Link>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 space-y-1">
          <div className="font-bold">Báo giá đã chuyển sang trạng thái Đã gửi (Sent)</div>
          <div>
            Tổng giá trị: <strong className="font-mono-tech">{formatVnd(result.grandTotalAmount)}</strong>{' '}
            · Hết hạn sau 7 ngày ({formatDateTime(result.expiresAt)})
          </div>
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-700 mb-1.5">
            Đường dẫn Magic Link gửi Zalo / SMS cho khách:
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={fullUrl}
              className="flex-1 h-10 px-3 rounded-lg border border-[#E2E6EC] bg-slate-50 font-mono-tech text-xs text-slate-800"
            />
            <Button variant="secondary" size="sm" onClick={handleCopy}>
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Đã chép' : 'Copy'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// 2. Approve By Advisor Modal (Approve on behalf of customer)
// -----------------------------------------------------------------------------
export function ApproveByAdvisorModal({
  open,
  roId,
  roNumber,
  activeRevision,
  lineItems,
  onClose,
}: {
  open: boolean;
  roId: string;
  roNumber: string;
  activeRevision: RoQuoteRevisionDto | null;
  lineItems: Array<AdvisorRoLineItemDto | AdminRoLineItemDto>;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [advisorNote, setAdvisorNote] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [declineAll, setDeclineAll] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const pendingItems = activeRevision
    ? lineItems.filter(
        (x) => x.quoteRevisionId === activeRevision.id && x.approvalStatus === 'Pending',
      )
    : [];

  useEffect(() => {
    if (!open) return;
    setAdvisorNote('Khách hàng xác nhận duyệt trực tiếp tại quầy / qua điện thoại');
    setSelectedIds(pendingItems.map((x) => x.id));
    setDeclineAll(false);
    setFormError(null);
  }, [open, activeRevision?.id]);

  function toggleItem(id: string, isMandatory: boolean) {
    if (isMandatory) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  const mutation = useMutation({
    mutationFn: () =>
      approveByAdvisor(roId, {
        advisorNote: advisorNote.trim(),
        quoteRevisionId: activeRevision?.id ?? null,
        selectedLineItemIds: declineAll ? [] : selectedIds,
        declineAll,
      }),
    onSuccess: () => {
      toast.success(
        declineAll
          ? `Đã ghi nhận khách từ chối báo giá v${activeRevision?.revisionNumber}`
          : `Đã duyệt báo giá v${activeRevision?.revisionNumber} hộ khách & giữ chỗ kho!`,
      );
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!advisorNote.trim()) {
      setFormError('Vui lòng nhập ghi chú xác nhận của Cố vấn.');
      return;
    }
    if (!declineAll && selectedIds.length === 0) {
      setFormError('Phải chọn ít nhất 1 hạng mục hoặc chọn Từ chối toàn bộ.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Duyệt Báo giá hộ Khách — ${roNumber} (v${activeRevision?.revisionNumber ?? 1})`}
      subtitle="Giữ chỗ tồn kho nguyên tử (Reserved / Shortage fallback) & ghi Audit Log"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button
            type="submit"
            form="advisor-approve-form"
            variant={declineAll ? 'danger' : 'primary'}
            loading={mutation.isPending}
          >
            {declineAll ? 'Xác nhận Từ chối toàn bộ' : 'Xác nhận Duyệt & Giữ chỗ kho'}
          </Button>
        </>
      }
    >
      <form id="advisor-approve-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        {activeRevision?.isSupplemental && (
          <label className="flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={declineAll}
              onChange={(e) => setDeclineAll(e.target.checked)}
              className="h-4 w-4 accent-red-600"
            />
            <span>Khách từ chối toàn bộ Báo giá phát sinh v{activeRevision.revisionNumber}</span>
          </label>
        )}

        {!declineAll && (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {pendingItems.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E6EC] p-3 text-xs cursor-pointer hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={item.isMandatory}
                      onChange={() => toggleItem(item.id, item.isMandatory)}
                      className="h-4 w-4 accent-[#EA580C]"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">{item.itemName}</div>
                      <div className="text-[11px] text-slate-500">
                        {item.itemCode} · SL: {item.quantity} {item.unit}
                        {item.isMandatory ? ' · Bắt buộc an toàn' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.isMandatory && <Lock className="w-3.5 h-3.5 text-slate-400" />}
                    <span className="font-mono-tech font-bold text-slate-900">
                      {formatVnd(item.totalAmount)}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Ghi chú xác nhận của Cố vấn <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={advisorNote}
            onChange={(e) => setAdvisorNote(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          />
        </div>
      </form>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// 3. Assign Service Bay & Start Work Modal
// -----------------------------------------------------------------------------
export function AssignBayModal({
  open,
  roId,
  roNumber,
  onClose,
}: {
  open: boolean;
  roId: string;
  roNumber: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [bayId, setBayId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const baysQuery = useQuery({
    queryKey: ['erp', user?.role, 'workshop-bays-assign'],
    queryFn: getServiceBays,
    enabled: open,
  });

  const availableBays = (baysQuery.data ?? []).filter((b) => b.status === 'Available');

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setBayId(availableBays[0]?.id ?? '');
  }, [open, baysQuery.data]);

  const mutation = useMutation({
    mutationFn: () => assignBayAndStart(roId, { serviceBayId: bayId }),
    onSuccess: () => {
      toast.success(`Đã đưa xe ${roNumber} lên cầu nâng (InProgress)`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!bayId) {
      setFormError('Vui lòng chọn cầu nâng đang rảnh.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Gán Cầu nâng & Bắt đầu Sửa chữa — ${roNumber}`}
      subtitle="Chuyển trạng thái Approved → InProgress và khóa cầu nâng"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="assign-bay-form" loading={mutation.isPending}>
            Đưa xe vào cầu
          </Button>
        </>
      }
    >
      <form id="assign-bay-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Chọn Cầu nâng đang sẵn sàng ({availableBays.length})
          </label>
          <select
            value={bayId}
            onChange={(e) => setBayId(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
          >
            <option value="">-- Chọn cầu nâng trống --</option>
            {availableBays.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} — {b.name} ({b.bayType})
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// 4. QC Review Modal (Pass -> Completed | Fail -> InProgress + Rework)
// -----------------------------------------------------------------------------
export function QcReviewModal({
  open,
  roId,
  roNumber,
  laborItems,
  onClose,
}: {
  open: boolean;
  roId: string;
  roNumber: string;
  laborItems: Array<AdvisorRoLineItemDto | AdminRoLineItemDto>;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [passed, setPassed] = useState(true);
  const [qcNote, setQcNote] = useState('');
  const [reworkIds, setReworkIds] = useState<string[]>([]);
  const [serviceBayId, setServiceBayId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const baysQuery = useQuery({
    queryKey: ['erp', user?.role, 'workshop-bays-qc'],
    queryFn: getServiceBays,
    enabled: open && !passed,
  });

  useEffect(() => {
    if (!open) return;
    setPassed(true);
    setQcNote('');
    setReworkIds([]);
    setServiceBayId('');
    setFormError(null);
  }, [open]);

  const mutation = useMutation({
    mutationFn: () =>
      qcReview(roId, {
        passed,
        qcNote: qcNote.trim() || null,
        reworkLaborLineItemIds: passed ? null : reworkIds,
        serviceBayId: passed || !serviceBayId ? null : serviceBayId,
      }),
    onSuccess: () => {
      toast.success(
        passed
          ? `Nghiệm thu QC ĐẠT cho ${roNumber} — Sẵn sàng bàn giao xe!`
          : `Đã trả ${roNumber} về xưởng làm lại (Rework)`,
      );
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!passed && !qcNote.trim()) {
      setFormError('Khi đánh trượt QC, bắt buộc nhập ghi chú lỗi kỹ thuật.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Nghiệm thu Chất lượng (QC) — ${roNumber}`}
      subtitle="Đạt QC sẽ khóa hoa hồng KTV & tính hạn bảo hành; Không đạt sẽ trả thợ làm lại"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button
            type="submit"
            form="qc-review-form"
            variant={passed ? 'primary' : 'danger'}
            loading={mutation.isPending}
          >
            {passed ? 'Xác nhận Đạt QC (Completed)' : 'Trả về làm lại (Fail QC)'}
          </Button>
        </>
      }
    >
      <form id="qc-review-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setPassed(true)}
            className={`p-3 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
              passed
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : 'bg-white border-[#E2E6EC] text-slate-600'
            }`}
          >
            Đạt chuẩn 100% (Pass)
          </button>
          <button
            type="button"
            onClick={() => setPassed(false)}
            className={`p-3 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
              !passed
                ? 'bg-red-50 border-red-500 text-red-900'
                : 'bg-white border-[#E2E6EC] text-slate-600'
            }`}
          >
            Chưa đạt — Cần làm lại (Fail)
          </button>
        </div>

        {!passed && (
          <>
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1.5">
                Chọn hạng mục công cần làm lại:
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {laborItems.map((l) => (
                  <label
                    key={l.id}
                    className="flex items-center gap-2 text-xs p-2 rounded-lg border border-[#E2E6EC]"
                  >
                    <input
                      type="checkbox"
                      checked={reworkIds.includes(l.id)}
                      onChange={() =>
                        setReworkIds((prev) =>
                          prev.includes(l.id) ? prev.filter((x) => x !== l.id) : [...prev, l.id],
                        )
                      }
                      className="h-3.5 w-3.5 accent-red-600"
                    />
                    <span>{l.itemName}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Gán lại cầu nâng (tùy chọn)
              </label>
              <select
                value={serviceBayId}
                onChange={(e) => setServiceBayId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm"
              >
                <option value="">-- Không gán cầu ngay --</option>
                {(baysQuery.data ?? [])
                  .filter((b) => b.status === 'Available')
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} — {b.name}
                    </option>
                  ))}
              </select>
            </div>
          </>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Ghi chú kiểm tra QC {!passed && <span className="text-red-500">*</span>}
          </label>
          <textarea
            rows={2}
            value={qcNote}
            onChange={(e) => setQcNote(e.target.value)}
            placeholder={
              passed
                ? 'Đã chạy thử kiểm tra đạt chuẩn bàn giao...'
                : 'Mô tả chi tiết lỗi cần kỹ thuật viên khắc phục...'
            }
            className="w-full p-3 rounded-lg border border-[#E2E6EC] bg-white text-sm"
          />
        </div>
      </form>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// 5. Cancel RO Modal
// -----------------------------------------------------------------------------
export function CancelRoModal({
  open,
  roId,
  roNumber,
  isApproved,
  onClose,
}: {
  open: boolean;
  roId: string;
  roNumber: string;
  isApproved: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [cancelReason, setCancelReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCancelReason('');
    setFormError(null);
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => cancelRepairOrder(roId, { cancelReason: cancelReason.trim() }),
    onSuccess: () => {
      toast.success(`Đã hủy lệnh sửa chữa ${roNumber}`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (cancelReason.trim().length < 5) {
      setFormError('Lý do hủy phải tối thiểu 5 ký tự.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Hủy Lệnh Sửa chữa — ${roNumber}`}
      subtitle="Ghi AuditLog bắt buộc (AI-RULE-12)"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Đóng
          </Button>
          <Button type="submit" form="cancel-ro-form" variant="danger" loading={mutation.isPending}>
            Xác nhận Hủy RO
          </Button>
        </>
      }
    >
      <form id="cancel-ro-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        {isApproved && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            RO đang ở trạng thái <strong>Approved</strong>: Hệ thống sẽ tự động hoàn trả toàn bộ{' '}
            <code>ReservedQty</code> về tồn khả dụng (ghi <code>ReleaseReserve</code> vào Sổ cái
            kho).
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Lý do hủy lệnh <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Nhập lý do hủy tối thiểu 5 ký tự..."
            className="w-full p-3 rounded-lg border border-[#E2E6EC] bg-white text-sm"
          />
        </div>
      </form>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// 6. Admin Discount Override Modal (> 5%)
// -----------------------------------------------------------------------------
export function DiscountOverrideModal({
  open,
  roId,
  roNumber,
  effectiveDiscountPercent,
  onClose,
}: {
  open: boolean;
  roId: string;
  roNumber: string;
  effectiveDiscountPercent: number;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setFormError(null);
  }, [open]);

  const mutation = useMutation({
    mutationFn: () => approveDiscountOverride(roId, { reason: reason.trim() }),
    onSuccess: () => {
      toast.success(`Admin đã phê duyệt ngoại lệ chiết khấu cho ${roNumber}`);
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setFormError('Vui lòng nhập lý do duyệt chiết khấu vượt trần 5%.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Duyệt Ngoại lệ Chiết khấu — ${roNumber}`}
      subtitle="Phê duyệt vượt trần 5.00% của Cố vấn Dịch vụ (Admin Only · AuditLog)"
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="discount-override-form" loading={mutation.isPending}>
            <ShieldCheck className="w-4 h-4" />
            Phê duyệt Ngoại lệ
          </Button>
        </>
      }
    >
      <form id="discount-override-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="rounded-xl bg-orange-50 border border-orange-200 p-3.5 text-xs text-orange-950">
          Chiết khấu hiệu dụng hiện tại:{' '}
          <Badge tone="orange" className="font-mono-tech font-bold">
            {effectiveDiscountPercent}%
          </Badge>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Lý do phê duyệt vượt trần <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Khách hàng VIP / hợp đồng đội xe bảo dưỡng định kỳ..."
            className="w-full p-3 rounded-lg border border-[#E2E6EC] bg-white text-sm"
          />
        </div>
      </form>
    </Modal>
  );
}

// -----------------------------------------------------------------------------
// 7. Request Partial Part Return Modal (Advisor/Admin during InProgress)
// -----------------------------------------------------------------------------
export function RequestPartReturnModal({
  roId,
  item,
  onClose,
}: {
  roId: string;
  item: AdvisorRoLineItemDto | AdminRoLineItemDto | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setReason('');
    setFormError(null);
  }, [item?.id]);

  const mutation = useMutation({
    mutationFn: () =>
      requestPartReturn(roId, item!.id, { reason: reason.trim() || 'Khách thay đổi phương án' }),
    onSuccess: (res) => {
      toast.success(
        res.fulfillmentStatus === 'ReturnPending'
          ? 'Đã gửi yêu cầu hoàn kho — Chờ Thủ kho xác nhận nhập lại'
          : 'Đã hủy dòng & giải phóng giữ chỗ tồn kho tức thì!',
      );
      queryClient.invalidateQueries({ queryKey: ['erp'] });
      onClose();
    },
    onError: (err) => setFormError(getErrorMessage(err)),
  });

  if (!item) return null;

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setFormError('Vui lòng nhập lý do hoàn trả phụ tùng.');
      return;
    }
    mutation.mutate();
  }

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title={`Yêu cầu Hoàn trả Phụ tùng — ${item.itemCode}`}
      subtitle={item.itemName}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Đóng
          </Button>
          <Button
            type="submit"
            form="request-return-form"
            variant="danger"
            loading={mutation.isPending}
          >
            Xác nhận Hoàn trả
          </Button>
        </>
      }
    >
      <form id="request-return-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          {item.fulfillmentStatus === 'Issued'
            ? 'Phụ tùng này ĐÃ XUẤT KHO: dòng sẽ chuyển sang ReturnPending để Thủ kho kiểm nhận nguyên vẹn và hoàn nhập lại tồn kho + WAC.'
            : 'Phụ tùng chưa xuất kho: hệ thống sẽ giải phóng ReservedQty về tồn khả dụng ngay lập tức.'}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Lý do hoàn trả <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Kiểm tra thực tế chi tiết cũ còn tốt, không cần thay..."
            className="w-full h-10 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm"
          />
        </div>
      </form>
    </Modal>
  );
}
