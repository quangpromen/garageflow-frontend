import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type {
  AccountsPayableDto,
  DebtStatus,
  PayableSourceType,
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
import { getPayables, payPayable } from './financeApi';
import { DEBT_STATUS_META, PAYABLE_SOURCE_META } from './financeBadges';

export function PayablesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<PayableSourceType | ''>('');
  const [statusFilter, setStatusFilter] = useState<DebtStatus | ''>('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [page, setPage] = useState(1);

  const [payTarget, setPayTarget] = useState<AccountsPayableDto | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('BankTransfer');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  const apQuery = useQuery({
    queryKey: [
      'erp',
      user?.role,
      'payables',
      { search, sourceFilter, statusFilter, overdueOnly, page },
    ],
    queryFn: () =>
      getPayables({
        search,
        sourceType: sourceFilter,
        status: statusFilter,
        overdueOnly,
        page,
        pageSize: 15,
      }),
  });

  const payMutation = useMutation({
    mutationFn: () =>
      payPayable(payTarget!.id, {
        amount: Math.round(payAmount),
        paymentMethod: payMethod,
        referenceNo: payRef.trim() || null,
        notes: payNotes.trim() || null,
      }),
    onSuccess: (res) => {
      toast.success(
        `Đã thanh toán ${formatVnd(res.settledAmount)} cho ${res.apNumber}. Còn nợ NCC: ${formatVnd(res.remainingAmount)}`,
      );
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
      setPayTarget(null);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const items = apQuery.data?.items ?? [];

  const summary = useMemo(() => {
    const remainingSum = items.reduce((s, x) => s + x.remainingAmount, 0);
    const overdueSum = items.filter((x) => x.isOverdue).reduce((s, x) => s + x.remainingAmount, 0);
    const overdueCount = items.filter((x) => x.isOverdue).length;
    return { remainingSum, overdueSum, overdueCount };
  }, [items]);

  function openPayModal(item: AccountsPayableDto) {
    setPayTarget(item);
    setPayAmount(item.remainingAmount);
    setPayMethod('BankTransfer');
    setPayRef('');
    setPayNotes('');
  }

  return (
    <div className="space-y-6">
      {/* Telemetry KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Tổng khoản Phải trả NCC (AP)</div>
          <div className="font-mono-tech text-2xl font-bold text-[#0F141B] mt-1">
            {apQuery.data?.totalCount ?? 0}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Số dư phải trả (trang hiện tại)</div>
          <div className="font-mono-tech text-2xl font-bold text-amber-700 mt-1">
            {formatVnd(summary.remainingSum)}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-red-200 p-4 shadow-xs bg-red-50/20">
          <div className="text-xs font-medium text-red-700">
            Khoản quá hạn NCC ({summary.overdueCount})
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
              placeholder="Tìm mã AP, nhà cung cấp, phiếu nhập, RO..."
              className="w-full h-9 rounded-xl border border-[#E2E6EC] bg-slate-50/70 pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20 focus:border-[#EA580C] focus:bg-white"
            />
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value as PayableSourceType | '');
              setPage(1);
            }}
            className="h-9 rounded-xl border border-[#E2E6EC] bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="">Tất cả nguồn</option>
            <option value="PurchaseReceipt">Nhập kho NCC</option>
            <option value="BuyInPart">Mua ngoài RO (Buy-In)</option>
          </select>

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

      {/* Payables Table */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] shadow-xs overflow-hidden">
        {apQuery.isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={5} cols={8} />
          </div>
        ) : apQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(apQuery.error)}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ArrowUpRight className="w-5 h-5" />}
            title="Không có khoản Công nợ Phải trả (AP)"
            description="Công nợ tự động phát sinh khi Thủ kho lập Phiếu nhập NCC hoặc nhận phụ tùng Buy-In cho RO."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">Mã AP / Ngày tạo</th>
                    <th className="py-3.5 px-4">Nhà cung cấp</th>
                    <th className="py-3.5 px-4">Nguồn & Chứng từ gốc</th>
                    <th className="py-3.5 px-4 text-right">Nợ gốc</th>
                    <th className="py-3.5 px-4 text-right">Đã trả</th>
                    <th className="py-3.5 px-4 text-right">Còn phải trả</th>
                    <th className="py-3.5 px-4">Hạn TT & Trạng thái</th>
                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {items.map((item) => {
                    const sourceMeta = PAYABLE_SOURCE_META[item.sourceType];
                    const statusMeta = DEBT_STATUS_META[item.status];
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/60 align-top">
                        <td className="py-3.5 px-4">
                          <div className="font-mono-tech font-bold text-[#0F141B]">
                            {item.apNumber}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {formatDate(item.createdAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{item.supplierName}</div>
                          <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                            {item.supplierCode}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 space-y-1">
                          <Badge tone={sourceMeta.tone}>{sourceMeta.label}</Badge>
                          <div className="font-mono-tech text-[11px] text-slate-700">
                            {item.purchaseReceiptNumber && (
                              <span>{item.purchaseReceiptNumber}</span>
                            )}
                            {item.repairOrderId && item.roNumber && (
                              <Link
                                to={`/app/repair-orders/${item.repairOrderId}`}
                                className="font-bold text-[#EA580C] hover:underline"
                              >
                                {item.roNumber}
                              </Link>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono-tech font-semibold text-slate-800 whitespace-nowrap">
                          {formatVnd(item.originalAmount)}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono-tech text-emerald-700 whitespace-nowrap">
                          {formatVnd(item.paidAmount)}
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
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => openPayModal(item)}
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              Thanh toán NCC
                            </Button>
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

            {apQuery.data && (
              <Pagination
                page={page}
                totalPages={apQuery.data.totalPages}
                totalCount={apQuery.data.totalCount}
                pageSize={apQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </section>

      {/* Pay Payable Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Thanh toán Nhà cung cấp — ${payTarget?.apNumber ?? ''}`}
        subtitle={
          payTarget
            ? `${payTarget.supplierName} · Còn nợ: ${formatVnd(payTarget.remainingAmount)}`
            : ''
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setPayTarget(null)}>
              Hủy
            </Button>
            <Button
              loading={payMutation.isPending}
              disabled={!payTarget || payAmount <= 0 || payAmount > payTarget.remainingAmount}
              onClick={() => payMutation.mutate()}
            >
              Xác nhận Thanh toán NCC
            </Button>
          </>
        }
      >
        {payTarget && (
          <div className="space-y-3 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Số tiền trả (VNĐ) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={payTarget.remainingAmount}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value) || 0)}
                  className="w-full h-10 rounded-xl border border-[#CBD5E1] px-3 font-mono-tech font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Hình thức thanh toán
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full h-10 rounded-xl border border-[#CBD5E1] px-3"
                >
                  <option value="BankTransfer">Chuyển khoản</option>
                  <option value="Cash">Tiền mặt</option>
                  <option value="Card">Thẻ</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Số UNC / Phiếu chi
              </label>
              <input
                type="text"
                value={payRef}
                onChange={(e) => setPayRef(e.target.value)}
                placeholder="Ví dụ: PC-NCC-202612..."
                className="w-full h-9 rounded-xl border border-[#CBD5E1] px-3"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ghi chú</label>
              <textarea
                rows={2}
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
