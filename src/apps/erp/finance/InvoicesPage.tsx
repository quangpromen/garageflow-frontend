import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Ban,
  Eye,
  EyeOff,
  FileDown,
  Receipt,
  Search,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import {
  hasRoGrandTotal,
  isAdminInvoice,
  type InvoiceDto,
  type InvoiceStatus,
  type RoListItemDto,
} from '@/shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  LicensePlateBadge,
  Modal,
  Pagination,
  TableSkeleton,
} from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { canCheckoutRo, canVoidInvoice } from '../config/rbac';
import { downloadRoPdf, getRepairOrders } from '../repair-orders/repairOrdersApi';
import { SplitPaymentCheckoutModal } from './SplitPaymentCheckoutModal';
import { getInvoices, voidInvoice } from './financeApi';
import {
  INVOICE_STATUS_META,
  PAYER_TYPE_META,
  PAYMENT_METHOD_META,
} from './financeBadges';

export function InvoicesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const canVoid = user ? canVoidInvoice(user.role) : false;
  const canCheckout = user ? canCheckoutRo(user.role) : false;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | ''>('');
  const [page, setPage] = useState(1);

  const [detailInvoice, setDetailInvoice] = useState<InvoiceDto | null>(null);
  const [voidTarget, setVoidTarget] = useState<InvoiceDto | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [checkoutTarget, setCheckoutTarget] = useState<{
    roId: string;
    roNumber: string;
    displayPlate: string;
    customerName: string;
    grandTotalAmount: number;
  } | null>(null);

  const completedRosQuery = useQuery({
    queryKey: ['erp', user?.role, 'completed-ros-for-checkout'],
    queryFn: () => getRepairOrders({ status: 'Completed', pageSize: 10 }),
    enabled: canCheckout,
  });

  const invoicesQuery = useQuery({
    queryKey: ['erp', user?.role, 'invoices', { search, statusFilter, page }],
    queryFn: () =>
      getInvoices({
        search,
        status: statusFilter,
        page,
        pageSize: 12,
      }),
  });

  const voidMutation = useMutation({
    mutationFn: () => voidInvoice(voidTarget!.id, { reason: voidReason.trim() }),
    onSuccess: (res) => {
      toast.success(`Đã hủy hóa đơn ${res.invoiceNumber} và đảo công nợ liên quan.`);
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
      setVoidTarget(null);
      setVoidReason('');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  async function handleDownloadInvoicePdf(inv: InvoiceDto) {
    setDownloadingId(inv.id);
    try {
      await downloadRoPdf(inv.repairOrderId, inv.roNumber, 'invoice');
      toast.success(`Đã tải Hóa đơn PDF (${inv.invoiceNumber})`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  }

  const readyRos = (completedRosQuery.data?.items ?? []).filter((ro: RoListItemDto) =>
    hasRoGrandTotal(ro),
  );
  const invoices = invoicesQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* AI-RULE-06 Notice for ServiceAdvisor */}
      {user?.role === 'ServiceAdvisor' && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 flex items-center gap-2 text-xs text-sky-950">
          <EyeOff className="w-4 h-4 text-sky-700 shrink-0" />
          <span>
            <strong>Chế độ Cố vấn Dịch vụ (AI-RULE-06):</strong> API trả{' '}
            <code className="font-mono-tech">AdvisorInvoiceDto</code> ẩn 100% giá vốn xuất kho,
            hoa hồng thợ & lãi ròng thực tế; chỉ Chủ Gara (Admin) được xem lãi thực và hủy hóa
            đơn đã thu tiền.
          </span>
        </div>
      )}

      {/* Ready to Checkout Strip */}
      {canCheckout && readyRos.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-emerald-950 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-700" />
                Xe đã nghiệm thu QC đạt — Chờ Quyết toán Split Payment ({readyRos.length})
              </h2>
              <p className="text-xs text-emerald-800 mt-0.5">
                Hỗ trợ tách nhiều nguồn tiền (Chủ xe tiền mặt/CK + Bảo hiểm ghi nợ AR).
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {readyRos.map((ro) => (
              <div
                key={ro.id}
                className="rounded-xl bg-white border border-emerald-200 p-3.5 flex items-center justify-between gap-3 shadow-2xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <LicensePlateBadge plate={ro.displayPlate} />
                    <Link
                      to={`/app/repair-orders/${ro.id}`}
                      className="font-mono-tech text-xs font-bold text-[#0F141B] hover:text-[#EA580C]"
                    >
                      {ro.roNumber}
                    </Link>
                  </div>
                  <div className="text-xs font-medium text-slate-800 truncate mt-1.5">
                    {ro.customerName}
                  </div>
                  <div className="font-mono-tech text-sm font-bold text-emerald-700 mt-0.5">
                    {formatVnd(ro.grandTotalAmount)}
                  </div>
                </div>

                <Button
                  size="sm"
                  onClick={() =>
                    setCheckoutTarget({
                      roId: ro.id,
                      roNumber: ro.roNumber,
                      displayPlate: ro.displayPlate,
                      customerName: ro.customerName,
                      grandTotalAmount: ro.grandTotalAmount,
                    })
                  }
                >
                  Quyết toán
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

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
              placeholder="Tìm số hóa đơn, mã RO, biển số, khách hàng..."
              className="w-full h-9 rounded-xl border border-[#E2E6EC] bg-slate-50/70 pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20 focus:border-[#EA580C] focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as InvoiceStatus | '');
              setPage(1);
            }}
            className="h-9 rounded-xl border border-[#E2E6EC] bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="Issued">Đã phát hành</option>
            <option value="Voided">Đã hủy (Voided)</option>
          </select>
        </div>

        <div className="text-xs text-slate-500">
          Tổng số:{' '}
          <strong className="font-mono-tech text-slate-900">
            {invoicesQuery.data?.totalCount ?? 0}
          </strong>{' '}
          hóa đơn
        </div>
      </section>

      {/* Invoices Table */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] shadow-xs overflow-hidden">
        {invoicesQuery.isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={5} cols={canVoid ? 8 : 6} />
          </div>
        ) : invoicesQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(invoicesQuery.error)}</div>
        ) : invoices.length === 0 ? (
          <EmptyState
            icon={<Receipt className="w-5 h-5" />}
            title="Chưa có hóa đơn quyết toán"
            description="Khi Lệnh sửa chữa đạt trạng thái Hoàn tất (Completed), bấm Quyết toán Split Payment để phát hành hóa đơn."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">Số Hóa đơn / RO</th>
                    <th className="py-3.5 px-4">Xe & Chủ xe</th>
                    <th className="py-3.5 px-4">Nguồn thanh toán (Split Payment)</th>
                    <th className="py-3.5 px-4 text-right">Doanh thu thuần</th>
                    <th className="py-3.5 px-4 text-right">Tổng gồm VAT</th>
                    {user?.role === 'Admin' && (
                      <>
                        <th className="py-3.5 px-4 text-right">Giá vốn + HH</th>
                        <th className="py-3.5 px-4 text-right">Lãi thực (NetProfit)</th>
                      </>
                    )}
                    <th className="py-3.5 px-4">Trạng thái</th>
                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {invoices.map((inv) => {
                    const statusMeta = INVOICE_STATUS_META[inv.status];
                    const adminData = isAdminInvoice(inv) ? inv : null;
                    const totalCosts = adminData
                      ? adminData.stockPartsCostTotal +
                        adminData.buyInPartsCostTotal +
                        adminData.technicianCommissionTotal
                      : 0;

                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/60 align-top">
                        <td className="py-3.5 px-4">
                          <div className="font-mono-tech font-bold text-[#0F141B]">
                            {inv.invoiceNumber}
                          </div>
                          <Link
                            to={`/app/repair-orders/${inv.repairOrderId}`}
                            className="font-mono-tech text-[11px] font-semibold text-[#EA580C] hover:underline"
                          >
                            {inv.roNumber}
                          </Link>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {formatDateTime(inv.issuedAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <LicensePlateBadge plate={inv.displayPlate} />
                          <div className="font-semibold text-slate-800 mt-1">
                            {inv.customerName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Thu ngân: {inv.issuedByName}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            {inv.paymentAllocations.map((alloc) => (
                              <div
                                key={alloc.id}
                                className="flex flex-wrap items-center gap-1.5 text-[11px]"
                              >
                                <Badge tone={PAYMENT_METHOD_META[alloc.paymentMethod].tone}>
                                  {PAYER_TYPE_META[alloc.payerType].label} ·{' '}
                                  {PAYMENT_METHOD_META[alloc.paymentMethod].label}
                                </Badge>
                                <span className="font-mono-tech font-semibold text-slate-800">
                                  {formatVnd(alloc.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono-tech">
                          <div className="font-semibold text-slate-900">
                            {formatVnd(inv.netRevenueExclVat)}
                          </div>
                          {inv.claimAdjustmentAmount > 0 && (
                            <div className="text-[11px] text-red-600">
                              Chế tài: -{formatVnd(inv.claimAdjustmentAmount)}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono-tech">
                          <div className="font-bold text-[#0F141B]">
                            {formatVnd(inv.grandTotalInclVat)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            VAT: {formatVnd(inv.vatTotal)}
                          </div>
                        </td>

                        {user?.role === 'Admin' && (
                          <>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono-tech text-slate-700">
                              {adminData ? formatVnd(totalCosts) : '—'}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono-tech">
                              {adminData ? (
                                <span
                                  className={cn(
                                    'font-bold',
                                    adminData.netProfitSnapshot >= 0
                                      ? 'text-emerald-700'
                                      : 'text-red-600',
                                  )}
                                >
                                  {formatVnd(adminData.netProfitSnapshot)}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                          </>
                        )}

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                          {inv.voidReason && (
                            <div className="text-[11px] text-red-600 mt-1 max-w-[140px] truncate">
                              {inv.voidReason}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setDetailInvoice(inv)}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Chi tiết
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              loading={downloadingId === inv.id}
                              onClick={() => void handleDownloadInvoicePdf(inv)}
                              title="Tải Hóa đơn PDF"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                            </Button>
                            {canVoid && inv.status === 'Issued' && (
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => {
                                  setVoidTarget(inv);
                                  setVoidReason('');
                                }}
                              >
                                <Ban className="w-3.5 h-3.5" />
                                Hủy HĐ
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {invoicesQuery.data && (
              <Pagination
                page={page}
                totalPages={invoicesQuery.data.totalPages}
                totalCount={invoicesQuery.data.totalCount}
                pageSize={invoicesQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </section>

      {/* Invoice Detail Modal */}
      <Modal
        open={Boolean(detailInvoice)}
        onClose={() => setDetailInvoice(null)}
        title={`Chi tiết Hóa đơn ${detailInvoice?.invoiceNumber ?? ''}`}
        subtitle={detailInvoice ? `${detailInvoice.roNumber} · ${detailInvoice.displayPlate}` : ''}
        size="lg"
        footer={
          detailInvoice && (
            <>
              <Button variant="outline" onClick={() => setDetailInvoice(null)}>
                Đóng
              </Button>
              <Button
                variant="secondary"
                loading={downloadingId === detailInvoice.id}
                onClick={() => void handleDownloadInvoicePdf(detailInvoice)}
              >
                <FileDown className="w-4 h-4" />
                Tải Hóa đơn PDF
              </Button>
            </>
          )
        }
      >
        {detailInvoice && (
          <div className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5 space-y-1">
                <div className="text-slate-500">Khách hàng / Biển số</div>
                <div className="font-semibold text-sm text-[#0F141B]">
                  {detailInvoice.customerName} ({detailInvoice.displayPlate})
                </div>
                <div className="text-slate-500">
                  Xuất lúc {formatDateTime(detailInvoice.issuedAt)} bởi {detailInvoice.issuedByName}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5 space-y-1 font-mono-tech">
                <div className="flex justify-between">
                  <span className="text-slate-500">Doanh thu thuần (trước VAT):</span>
                  <span className="font-semibold">{formatVnd(detailInvoice.netRevenueExclVat)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Thuế VAT:</span>
                  <span>{formatVnd(detailInvoice.vatTotal)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#0F141B] pt-1 border-t border-slate-200">
                  <span>Tổng thanh toán:</span>
                  <span>{formatVnd(detailInvoice.grandTotalInclVat)}</span>
                </div>
              </div>
            </div>

            {isAdminInvoice(detailInvoice) && (
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-1.5 font-mono-tech">
                <div className="font-sans font-bold text-emerald-950 mb-1">
                  Phân tích Lãi gộp Thực tế (FR-FIN-03 · Admin Only)
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Giá vốn phụ tùng kho (StockPart):</span>
                  <span>-{formatVnd(detailInvoice.stockPartsCostTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Giá vốn mua ngoài (BuyInPart):</span>
                  <span>-{formatVnd(detailInvoice.buyInPartsCostTotal)}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Hoa hồng Kỹ thuật viên:</span>
                  <span>-{formatVnd(detailInvoice.technicianCommissionTotal)}</span>
                </div>
                {detailInvoice.claimAdjustmentAmount > 0 && (
                  <div className="flex justify-between text-red-700">
                    <span>Giảm trừ chế tài bảo hiểm:</span>
                    <span>-{formatVnd(detailInvoice.claimAdjustmentAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-emerald-800 pt-1.5 border-t border-emerald-200">
                  <span>Lãi ròng thực tế (NetProfitSnapshot):</span>
                  <span>{formatVnd(detailInvoice.netProfitSnapshot)}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="font-bold text-slate-800">
                Phân bổ nguồn tiền ({detailInvoice.paymentAllocations.length})
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#E2E6EC]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3">Đối tượng trả</th>
                      <th className="py-2.5 px-3">Hình thức</th>
                      <th className="py-2.5 px-3">Tham chiếu / Mã AR</th>
                      <th className="py-2.5 px-3 text-right">Số tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E6EC]">
                    {detailInvoice.paymentAllocations.map((alloc) => (
                      <tr key={alloc.id}>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {alloc.payerCustomerName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {PAYER_TYPE_META[alloc.payerType].label}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge tone={PAYMENT_METHOD_META[alloc.paymentMethod].tone}>
                            {PAYMENT_METHOD_META[alloc.paymentMethod].label}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 font-mono-tech text-[11px] text-slate-600">
                          {alloc.transactionRef || '—'}
                          {alloc.arNumber ? ` · ${alloc.arNumber}` : ''}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tech font-bold text-slate-900">
                          {formatVnd(alloc.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Void Invoice Modal (Admin Only) */}
      <Modal
        open={Boolean(voidTarget)}
        onClose={() => setVoidTarget(null)}
        title={`Hủy Hóa đơn (Void) — ${voidTarget?.invoiceNumber ?? ''}`}
        subtitle="Thao tác đặc quyền Admin: đảo công nợ AR, trả RO về Completed và ghi AuditLog"
        footer={
          <>
            <Button variant="outline" onClick={() => setVoidTarget(null)}>
              Quay lại
            </Button>
            <Button
              variant="danger"
              loading={voidMutation.isPending}
              disabled={voidReason.trim().length < 5}
              onClick={() => voidMutation.mutate()}
            >
              Xác nhận Hủy Hóa đơn
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-red-900">
            Lưu ý: Chỉ có thể hủy hóa đơn khi chưa phát sinh giao dịch thu nợ trên khoản AR liên
            quan. Mọi thao tác hủy được lưu vết bất biến trong Nhật ký Kiểm toán.
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Lý do hủy hóa đơn (tối thiểu 5 ký tự) <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Ví dụ: Khách yêu cầu tách lại hóa đơn sang tên công ty..."
              className="w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs"
            />
          </div>
        </div>
      </Modal>

      {/* Split Payment Modal from Ready-to-Checkout Strip */}
      {checkoutTarget && (
        <SplitPaymentCheckoutModal
          open
          roId={checkoutTarget.roId}
          roNumber={checkoutTarget.roNumber}
          displayPlate={checkoutTarget.displayPlate}
          customerId=""
          customerName={checkoutTarget.customerName}
          grandTotalAmount={checkoutTarget.grandTotalAmount}
          onClose={() => setCheckoutTarget(null)}
        />
      )}
    </div>
  );
}
