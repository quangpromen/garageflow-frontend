import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownLeft,
  Banknote,
  FileWarning,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type {
  AccountsReceivableDto,
  DebtStatus,
  PaymentMethod,
} from '@/shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  Modal,
  Pagination,
  TableSkeleton,
} from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDate, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { canApproveArWriteOff } from '../config/rbac';
import {
  collectReceivable,
  getReceivables,
  writeOffReceivable,
} from './financeApi';
import { DEBT_STATUS_META } from './financeBadges';

export function ReceivablesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canWriteOff = user ? canApproveArWriteOff(user.role) : false;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<DebtStatus | ''>('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [collectTarget, setCollectTarget] = useState<AccountsReceivableDto | null>(null);
  const [collectAmount, setCollectAmount] = useState(0);
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>('BankTransfer');
  const [collectRef, setCollectRef] = useState('');
  const [collectNotes, setCollectNotes] = useState('');

  const [writeOffTarget, setWriteOffTarget] = useState<AccountsReceivableDto | null>(null);
  const [writeOffAmount, setWriteOffAmount] = useState(0);
  const [writeOffReason, setWriteOffReason] = useState('');
  const [writeOffRef, setWriteOffRef] = useState('');

  const arQuery = useQuery({
    queryKey: ['erp', user?.role, 'receivables', { search, statusFilter, overdueOnly, page }],
    queryFn: () =>
      getReceivables({
        search,
        status: statusFilter,
        overdueOnly,
        page,
        pageSize: 15,
      }),
  });

  const collectMutation = useMutation({
    mutationFn: () =>
      collectReceivable(collectTarget!.id, {
        amount: Math.round(collectAmount),
        paymentMethod: collectMethod,
        referenceNo: collectRef.trim() || null,
        notes: collectNotes.trim() || null,
      }),
    onSuccess: (res) => {
      toast.success(
        `Đã thu ${formatVnd(res.settledAmount)} cho ${res.arNumber}. Còn lại: ${formatVnd(res.remainingAmount)}`,
      );
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
      setCollectTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const writeOffMutation = useMutation({
    mutationFn: () =>
      writeOffReceivable(writeOffTarget!.id, {
        amount: Math.round(writeOffAmount),
        reason: writeOffReason.trim(),
        referenceNo: writeOffRef.trim() || null,
      }),
    onSuccess: (res) => {
      toast.success(
        `Đã ghi giảm trừ chế tài ${formatVnd(res.writeOffAmountAdded)} cho ${res.arNumber}. Lãi ròng HĐ ${res.invoiceNumber} cập nhật còn ${formatVnd(res.invoiceNetProfitSnapshot)}.`,
      );
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
      setWriteOffTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const items = arQuery.data?.items ?? [];

  const summary = useMemo(() => {
    const remainingSum = items.reduce((s, x) => s + x.remainingAmount, 0);
    const overdueSum = items.filter((x) => x.isOverdue).reduce((s, x) => s + x.remainingAmount, 0);
    const overdueCount = items.filter((x) => x.isOverdue).length;
    return { remainingSum, overdueSum, overdueCount };
  }, [items]);

  function openCollectModal(item: AccountsReceivableDto) {
    setCollectTarget(item);
    setCollectAmount(item.remainingAmount);
    setCollectMethod('BankTransfer');
    setCollectRef('');
    setCollectNotes('');
  }

  function openWriteOffModal(item: AccountsReceivableDto) {
    setWriteOffTarget(item);
    setWriteOffAmount(Math.min(item.remainingAmount, 500000));
    setWriteOffReason('');
    setWriteOffRef('');
  }

  return (
    <div className="space-y-6">
      {/* Telemetry KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Tổng khoản Phải thu (AR)</div>
          <div className="font-mono-tech text-2xl font-bold text-[#0F141B] mt-1">
            {arQuery.data?.totalCount ?? 0}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Số dư còn phải thu (trang hiện tại)</div>
          <div className="font-mono-tech text-2xl font-bold text-sky-700 mt-1">
            {formatVnd(summary.remainingSum)}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-red-200 p-4 shadow-xs bg-red-50/20">
          <div className="text-xs font-medium text-red-700">
            Khoản quá hạn ({summary.overdueCount})
          </div>
          <div className="font-mono-tech text-2xl font-bold text-red-600 mt-1">
            {formatVnd(summary.overdueSum)}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã AR, khách hàng, bảo hiểm, số RO/HĐ..."
              className="w-full h-9 rounded-xl border border-[#E2E6EC] bg-slate-50/70 pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20 focus:border-[#EA580C] focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as DebtStatus | '');
              setPage(1);
            }}
            className="h-9 rounded-xl border border-[#E2E6EC] bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Unpaid">Chưa thanh toán</option>
            <option value="Partial">Thanh toán 1 phần</option>
            <option value="Paid">Đã tất toán</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setOverdueOnly((v) => !v);
              setPage(1);
            }}
            className={cn(
              'h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer',
              overdueOnly
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-white text-slate-700 border-[#E2E6EC] hover:bg-slate-50',
            )}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Chỉ khoản quá hạn
          </button>
        </div>
      </section>

      {/* Receivables Table */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] shadow-xs overflow-hidden">
        {arQuery.isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={5} cols={8} />
          </div>
        ) : arQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(arQuery.error)}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ArrowDownLeft className="w-5 h-5" />}
            title="Không có khoản Công nợ Phải thu (AR)"
            description="Công nợ phát sinh khi quyết toán Split Payment bằng hình thức Ghi nợ (ReceivableCredit)."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">Mã AR / Ngày tạo</th>
                    <th className="py-3.5 px-4">Khách hàng / Hãng Bảo hiểm</th>
                    <th className="py-3.5 px-4">RO / Hóa đơn</th>
                    <th className="py-3.5 px-4 text-right">Nợ gốc</th>
                    <th className="py-3.5 px-4 text-right">Đã thu / Chế tài</th>
                    <th className="py-3.5 px-4 text-right">Còn phải thu</th>
                    <th className="py-3.5 px-4">Hạn TT & Trạng thái</th>
                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {items.map((item) => {
                    const statusMeta = DEBT_STATUS_META[item.status];
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 align-top">
                        <td className="py-3.5 px-4">
                          <div className="font-mono-tech font-bold text-[#0F141B]">
                            {item.arNumber}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {formatDate(item.createdAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{item.customerName}</div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="font-mono-tech text-[11px] text-slate-500">
                              {item.customerCode}
                            </span>
                            <Badge tone={item.customerType === 'Insurance' ? 'sky' : 'neutral'}>
                              {item.customerType === 'Insurance'
                                ? 'Bảo hiểm'
                                : item.customerType === 'Corporate'
                                  ? 'Doanh nghiệp'
                                  : 'Cá nhân'}
                            </Badge>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono-tech">
                          <Link
                            to={`/app/repair-orders/${item.repairOrderId}`}
                            className="font-bold text-[#EA580C] hover:underline"
                          >
                            {item.roNumber}
                          </Link>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {item.invoiceNumber}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono-tech font-semibold text-slate-800 whitespace-nowrap">
                          {formatVnd(item.originalAmount)}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono-tech whitespace-nowrap">
                          <div className="text-emerald-700">Thu: {formatVnd(item.paidAmount)}</div>
                          {item.writeOffAmount > 0 && (
                            <div className="text-red-600 text-[11px]">
                              Chế tài: {formatVnd(item.writeOffAmount)}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono-tech font-bold text-[#0F141B] whitespace-nowrap">
                          {formatVnd(item.remainingAmount)}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap space-y-1">
                          <div className="font-mono-tech text-[11px] text-slate-700">
                            Hạn: {formatDate(item.dueDate)}
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                            {item.isOverdue && (
                              <Badge tone="red">Quá hạn {item.daysOverdue} ngày</Badge>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {item.remainingAmount > 0 ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => openCollectModal(item)}
                              >
                                <Banknote className="w-3.5 h-3.5" />
                                Thu nợ
                              </Button>
                              {canWriteOff && (
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => openWriteOffModal(item)}
                                >
                                  <FileWarning className="w-3.5 h-3.5" />
                                  Chế tài
                                </Button>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 font-medium">Đã tất toán</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {arQuery.data && (
              <Pagination
                page={page}
                totalPages={arQuery.data.totalPages}
                totalCount={arQuery.data.totalCount}
                pageSize={arQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </section>

      {/* Collect Receivable Modal */}
      <Modal
        open={Boolean(collectTarget)}
        onClose={() => setCollectTarget(null)}
        title={`Thu nợ Phải thu — ${collectTarget?.arNumber ?? ''}`}
        subtitle={
          collectTarget
            ? `${collectTarget.customerName} · Còn lại: ${formatVnd(collectTarget.remainingAmount)}`
            : ''
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setCollectTarget(null)}>
              Hủy
            </Button>
            <Button
              loading={collectMutation.isPending}
              disabled={
                !collectTarget ||
                collectAmount <= 0 ||
                collectAmount > collectTarget.remainingAmount
              }
              onClick={() => collectMutation.mutate()}
            >
              Xác nhận Thu nợ
            </Button>
          </>
        }
      >
        {collectTarget && (
          <div className="space-y-3 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Số tiền thu (VNĐ) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={collectTarget.remainingAmount}
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(Number(e.target.value) || 0)}
                  className="w-full h-10 rounded-xl border border-[#CBD5E1] px-3 font-mono-tech font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hình thức thanh toán
                </label>
                <select
                  value={collectMethod}
                  onChange={(e) => setCollectMethod(e.target.value as PaymentMethod)}
                  className="w-full h-10 rounded-xl border border-[#CBD5E1] px-3"
                >
                  <option value="BankTransfer">Chuyển khoản</option>
                  <option value="Cash">Tiền mặt</option>
                  <option value="Card">Quẹt thẻ</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Số chứng từ / UNC ngân hàng
              </label>
              <input
                type="text"
                value={collectRef}
                onChange={(e) => setCollectRef(e.target.value)}
                placeholder="Ví dụ: UNC-PVI-202612..."
                className="w-full h-9 rounded-xl border border-[#CBD5E1] px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ghi chú</label>
              <textarea
                rows={2}
                value={collectNotes}
                onChange={(e) => setCollectNotes(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Admin Claim Write-Off Modal (FR-FIN-02) */}
      <Modal
        open={Boolean(writeOffTarget)}
        onClose={() => setWriteOffTarget(null)}
        title={`Duyệt Giảm trừ Chế tài Bảo hiểm — ${writeOffTarget?.arNumber ?? ''}`}
        subtitle={
          writeOffTarget
            ? `${writeOffTarget.customerName} · Hóa đơn ${writeOffTarget.invoiceNumber}`
            : ''
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setWriteOffTarget(null)}>
              Hủy
            </Button>
            <Button
              variant="danger"
              loading={writeOffMutation.isPending}
              disabled={
                !writeOffTarget ||
                writeOffAmount <= 0 ||
                writeOffAmount > writeOffTarget.remainingAmount ||
                writeOffReason.trim().length < 5
              }
              onClick={() => writeOffMutation.mutate()}
            >
              Xác nhận Giảm trừ Chế tài
            </Button>
          </>
        }
      >
        {writeOffTarget && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-950 leading-relaxed">
              <strong>Quy tắc Kế toán Chế tài (FR-FIN-02 · Admin Only):</strong> Khoản giảm trừ
              này sẽ cộng vào <code className="font-mono-tech">ClaimAdjustmentAmount</code>, khấu
              trừ trực tiếp vào <strong>Lãi thực (NetProfitSnapshot)</strong> của hóa đơn{' '}
              <strong className="font-mono-tech">{writeOffTarget.invoiceNumber}</strong> và ghi vết
              bất biến vào <code className="font-mono-tech">AuditLog</code>.
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Số tiền giảm trừ (VNĐ) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={writeOffTarget.remainingAmount}
                  value={writeOffAmount}
                  onChange={(e) => setWriteOffAmount(Number(e.target.value) || 0)}
                  className="w-full h-10 rounded-xl border border-[#CBD5E1] px-3 font-mono-tech font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Số biên bản chế tài
                </label>
                <input
                  type="text"
                  value={writeOffRef}
                  onChange={(e) => setWriteOffRef(e.target.value)}
                  placeholder="Ví dụ: BBCT-BV-2026..."
                  className="w-full h-10 rounded-xl border border-[#CBD5E1] px-3"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Lý do duyệt chế tài (tối thiểu 5 ký tự) <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={writeOffReason}
                onChange={(e) => setWriteOffReason(e.target.value)}
                placeholder="Ví dụ: Giám định viên Bảo Việt áp mức khấu hao vật tư sơn 500,000đ..."
                className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
