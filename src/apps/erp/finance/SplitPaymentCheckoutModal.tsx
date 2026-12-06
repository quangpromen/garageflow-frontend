import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Plus, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { InvoiceDto, PayerType, PaymentMethod } from '@/shared/types/api';
import { Badge, Button, LicensePlateBadge, Modal } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { getCustomers } from '../crm/crmApi';
import { checkoutRepairOrder } from './financeApi';

interface AllocationRowState {
  key: string;
  payerType: PayerType;
  payerCustomerId: string;
  paymentMethod: PaymentMethod;
  amount: number;
  transactionRef: string;
}

interface SplitPaymentCheckoutModalProps {
  open: boolean;
  roId: string;
  roNumber: string;
  displayPlate: string;
  customerId: string;
  customerName: string;
  grandTotalAmount: number;
  onClose: () => void;
  onSuccess?: (invoice: InvoiceDto) => void;
}

export function SplitPaymentCheckoutModal({
  open,
  roId,
  roNumber,
  displayPlate,
  customerId,
  customerName,
  grandTotalAmount,
  onClose,
  onSuccess,
}: SplitPaymentCheckoutModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [rows, setRows] = useState<AllocationRowState[]>([]);
  const [seq, setSeq] = useState(1);

  const customersQuery = useQuery({
    queryKey: ['erp', user?.role, 'checkout-customers'],
    queryFn: () => getCustomers({ pageSize: 100 }),
    enabled: open,
  });

  const customers = useMemo(() => customersQuery.data?.items ?? [], [customersQuery.data]);
  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  useEffect(() => {
    if (!open) return;
    setRows([
      {
        key: 'alloc-0',
        payerType: 'VehicleOwner',
        payerCustomerId: customerId,
        paymentMethod: 'Cash',
        amount: Math.round(grandTotalAmount),
        transactionRef: '',
      },
    ]);
    setSeq(1);
  }, [open, roId, customerId, grandTotalAmount]);

  useEffect(() => {
    if (!open || customers.length === 0) return;
    setRows((prev) =>
      prev.map((row) => {
        if (row.payerCustomerId && customerMap.has(row.payerCustomerId)) {
          return row;
        }
        const matched =
          customers.find((c) => c.fullName === customerName) ?? customers[0];
        return matched ? { ...row, payerCustomerId: matched.id } : row;
      }),
    );
  }, [open, customers, customerMap, customerName]);

  const allocatedTotal = useMemo(
    () => rows.reduce((sum, r) => sum + (Number.isFinite(r.amount) ? r.amount : 0), 0),
    [rows],
  );
  const remainingDiff = Math.round(grandTotalAmount) - Math.round(allocatedTotal);

  const checkoutMutation = useMutation({
    mutationFn: () =>
      checkoutRepairOrder(roId, {
        allocations: rows.map((r) => ({
          payerType: r.payerType,
          payerCustomerId: r.payerCustomerId || null,
          paymentMethod: r.paymentMethod,
          amount: Math.round(r.amount),
          transactionRef: r.transactionRef.trim() || null,
        })),
      }),
    onSuccess: (invoice) => {
      toast.success(`Đã quyết toán & xuất hóa đơn ${invoice.invoiceNumber} cho ${roNumber}!`);
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
      onSuccess?.(invoice);
      onClose();
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  function updateRow(key: string, patch: Partial<AllocationRowState>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function handlePayerTypeChange(row: AllocationRowState, nextType: PayerType) {
    let nextCustomerId = customerId;
    let nextMethod = row.paymentMethod;
    if (nextType === 'InsuranceCompany') {
      const ins = customers.find((c) => c.customerType === 'Insurance');
      if (ins) nextCustomerId = ins.id;
      nextMethod = 'ReceivableCredit';
    } else if (nextType === 'CorporateAccount') {
      const corp = customers.find((c) => c.customerType === 'Corporate');
      if (corp) nextCustomerId = corp.id;
    } else {
      nextCustomerId = customerId;
    }
    updateRow(row.key, {
      payerType: nextType,
      payerCustomerId: nextCustomerId,
      paymentMethod: nextMethod,
    });
  }

  function handleAddRow() {
    const ins = customers.find((c) => c.customerType === 'Insurance');
    const suggestedAmount = remainingDiff > 0 ? remainingDiff : 0;
    setRows((prev) => [
      ...prev,
      {
        key: `alloc-${seq}`,
        payerType: ins ? 'InsuranceCompany' : 'VehicleOwner',
        payerCustomerId: ins?.id ?? customerId,
        paymentMethod: ins ? 'ReceivableCredit' : 'BankTransfer',
        amount: suggestedAmount,
        transactionRef: '',
      },
    ]);
    setSeq((n) => n + 1);
  }

  function handleRemoveRow(key: string) {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.key !== key) : prev));
  }

  const creditWarnings = rows
    .filter((r) => r.paymentMethod === 'ReceivableCredit')
    .map((r) => {
      const c = customerMap.get(r.payerCustomerId);
      if (!c) return null;
      const available = Math.max(0, c.creditLimit - c.currentReceivableBalance);
      if (r.amount > available) {
        return `${c.fullName}: số ghi nợ (${formatVnd(r.amount)}) vượt hạn mức khả dụng (${formatVnd(available)})`;
      }
      return null;
    })
    .filter(Boolean) as string[];

  const canSubmit =
    rows.length > 0 &&
    rows.every((r) => r.amount > 0 && Boolean(r.payerCustomerId)) &&
    remainingDiff === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Quyết toán Tách nguồn (Split Payment) — ${roNumber}`}
      subtitle={`Khách hàng: ${customerName}`}
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={checkoutMutation.isPending}>
            Hủy bỏ
          </Button>
          <Button
            onClick={() => checkoutMutation.mutate()}
            loading={checkoutMutation.isPending}
            disabled={!canSubmit}
          >
            <Wallet className="w-4 h-4" />
            Xác nhận Quyết toán ({formatVnd(grandTotalAmount)})
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Summary Strip */}
        <div className="rounded-xl bg-[#0F141B] text-white p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LicensePlateBadge plate={displayPlate} />
            <div>
              <div className="font-mono-tech text-sm font-bold">{roNumber}</div>
              <div className="text-xs text-slate-300">{customerName}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-right">
            <div>
              <div className="text-[11px] text-slate-400">Tổng hóa đơn (gồm VAT)</div>
              <div className="font-mono-tech text-lg font-bold text-white">
                {formatVnd(grandTotalAmount)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Đã phân bổ</div>
              <div
                data-testid="split-allocated-total"
                className={cn(
                  'font-mono-tech text-lg font-bold',
                  remainingDiff === 0 ? 'text-emerald-400' : 'text-amber-400',
                )}
              >
                {formatVnd(allocatedTotal)}
              </div>
            </div>
          </div>
        </div>

        {/* Balance Validation Banner */}
        <div
          data-testid="split-balance-status"
          className={cn(
            'rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs',
            remainingDiff === 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-950',
          )}
        >
          <div className="flex items-center gap-2 font-semibold">
            {remainingDiff === 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Khớp 100% hóa đơn — Sẵn sàng xuất Hóa đơn & chốt NetProfit
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                {remainingDiff > 0
                  ? `Còn thiếu ${formatVnd(remainingDiff)} chưa phân bổ`
                  : `Đang phân bổ dư ${formatVnd(Math.abs(remainingDiff))}`}
              </>
            )}
          </div>
          <Button type="button" size="sm" variant="outline" onClick={handleAddRow}>
            <Plus className="w-3.5 h-3.5" />
            Thêm nguồn thanh toán
          </Button>
        </div>

        {/* Allocation Rows */}
        <div className="space-y-3">
          {rows.map((row, idx) => {
            const payerCustomer = customerMap.get(row.payerCustomerId);
            const availableCredit = payerCustomer
              ? Math.max(0, payerCustomer.creditLimit - payerCustomer.currentReceivableBalance)
              : null;
            const filteredCustomers =
              row.payerType === 'InsuranceCompany'
                ? customers.filter((c) => c.customerType === 'Insurance')
                : row.payerType === 'CorporateAccount'
                  ? customers.filter((c) => c.customerType === 'Corporate')
                  : customers;

            return (
              <div
                key={row.key}
                data-split-row={idx}
                className="rounded-xl border border-[#E2E6EC] bg-slate-50/70 p-3.5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F141B]">
                    Nguồn thanh toán #{idx + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    {remainingDiff !== 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateRow(row.key, {
                            amount: Math.max(0, Math.round(row.amount + remainingDiff)),
                          })
                        }
                        className="text-[11px] font-semibold text-[#EA580C] hover:underline cursor-pointer"
                      >
                        Bù phần lệch ({formatVnd(Math.max(0, row.amount + remainingDiff))})
                      </button>
                    )}
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.key)}
                        aria-label={`Xóa nguồn ${idx + 1}`}
                        className="h-7 w-7 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Bên thanh toán
                    </label>
                    <select
                      value={row.payerType}
                      onChange={(e) => handlePayerTypeChange(row, e.target.value as PayerType)}
                      className="w-full h-9 rounded-lg border border-[#E2E6EC] bg-white px-2.5 text-xs"
                    >
                      <option value="VehicleOwner">Chủ xe</option>
                      <option value="InsuranceCompany">Hãng Bảo hiểm</option>
                      <option value="CorporateAccount">Doanh nghiệp</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Đối tượng cụ thể
                    </label>
                    <select
                      value={row.payerCustomerId}
                      onChange={(e) =>
                        updateRow(row.key, { payerCustomerId: e.target.value })
                      }
                      className="w-full h-9 rounded-lg border border-[#E2E6EC] bg-white px-2.5 text-xs"
                    >
                      {(filteredCustomers.length > 0 ? filteredCustomers : customers).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.fullName} ({c.code})
                        </option>
                      ))}
                      {customers.length === 0 && (
                        <option value={customerId}>{customerName}</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Hình thức</label>
                    <select
                      value={row.paymentMethod}
                      onChange={(e) =>
                        updateRow(row.key, { paymentMethod: e.target.value as PaymentMethod })
                      }
                      className="w-full h-9 rounded-lg border border-[#E2E6EC] bg-white px-2.5 text-xs"
                    >
                      <option value="Cash">Tiền mặt</option>
                      <option value="BankTransfer">Chuyển khoản</option>
                      <option value="Card">Quẹt thẻ</option>
                      <option value="ReceivableCredit">Ghi nợ công nợ (AR)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Số tiền (VNĐ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={row.amount}
                      onChange={(e) =>
                        updateRow(row.key, {
                          amount: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full h-9 rounded-lg border border-[#E2E6EC] bg-white px-2.5 font-mono-tech font-bold text-right"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 items-center text-xs">
                  <div>
                    <input
                      type="text"
                      value={row.transactionRef}
                      onChange={(e) =>
                        updateRow(row.key, { transactionRef: e.target.value })
                      }
                      placeholder="Mã chứng từ / Hồ sơ bồi thường (tùy chọn)..."
                      className="w-full h-8 rounded-lg border border-[#E2E6EC] bg-white px-2.5 text-xs"
                    />
                  </div>

                  {row.paymentMethod === 'ReceivableCredit' && payerCustomer && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Badge
                        tone={
                          availableCredit !== null && row.amount > availableCredit
                            ? 'red'
                            : 'sky'
                        }
                      >
                        Hạn mức: {formatVnd(payerCustomer.creditLimit)} · Đang nợ:{' '}
                        {formatVnd(payerCustomer.currentReceivableBalance)} · Còn được nợ:{' '}
                        {formatVnd(availableCredit)}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {creditWarnings.length > 0 && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-800 space-y-1">
            <div className="font-bold">Cảnh báo vượt Hạn mức Công nợ (CREDIT_LIMIT_EXCEEDED):</div>
            {creditWarnings.map((w) => (
              <div key={w}>• {w}</div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
