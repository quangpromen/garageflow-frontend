import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  BarChart3,
  ExternalLink,
  PackageMinus,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import { Badge, Button, TableSkeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatDate, formatNumber, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { getExecutiveDashboard } from './financeApi';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(
  /\/+$/,
  '',
);

type RangePreset = '30d' | '90d' | '365d';

function getIsoRange(days: number): { fromDate: string; toDate: string } {
  const now = new Date();
  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    fromDate: from.toISOString(),
    toDate: now.toISOString(),
  };
}

export function ExecutiveDashboardPage() {
  const { user } = useAuth();
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [groupBy, setGroupBy] = useState<'day' | 'month'>('day');

  const rangeParams = useMemo(() => {
    const days = preset === '365d' ? 365 : preset === '90d' ? 90 : 30;
    return { ...getIsoRange(days), groupBy };
  }, [preset, groupBy]);

  const dashboardQuery = useQuery({
    queryKey: ['erp', user?.role, 'executive-dashboard', preset, groupBy],
    queryFn: () => getExecutiveDashboard(rangeParams),
  });

  const data = dashboardQuery.data;
  const maxSeriesVal = useMemo(() => {
    const points = data?.revenueProfitSeries ?? [];
    const max = Math.max(
      ...points.map((p) => Math.max(p.actualNetRevenueExclVat, p.netProfitTotal, 0)),
      1,
    );
    return max;
  }, [data?.revenueProfitSeries]);

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: '30d', label: '30 ngày gần nhất' },
              { id: '90d', label: '90 ngày' },
              { id: '365d', label: '365 ngày' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setPreset(item.id)}
              className={cn(
                'h-9 px-3.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer',
                preset === item.id
                  ? 'bg-[#0F141B] text-white border-[#0F141B]'
                  : 'bg-white text-slate-700 border-[#E2E6EC] hover:bg-slate-50',
              )}
            >
              {item.label}
            </button>
          ))}

          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as 'day' | 'month')}
            className="h-9 rounded-xl border border-[#E2E6EC] bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="day">Nhóm theo Ngày</option>
            <option value="month">Nhóm theo Tháng</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`${API_BASE_URL}/hangfire`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E6EC] bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            Hangfire Jobs
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void dashboardQuery.refetch()}
            disabled={dashboardQuery.isFetching}
          >
            <RefreshCw className={cn('w-3.5 h-3.5', dashboardQuery.isFetching && 'animate-spin')} />
            Làm mới
          </Button>
        </div>
      </section>

      {dashboardQuery.isLoading ? (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-32 rounded-2xl bg-white border border-[#E2E6EC] animate-pulse"
              />
            ))}
          </div>
          <div className="rounded-2xl bg-white border border-[#E2E6EC] p-5">
            <TableSkeleton rows={4} cols={5} />
          </div>
        </div>
      ) : dashboardQuery.isError || !data ? (
        <div className="rounded-2xl bg-white border border-red-200 p-6 text-sm text-red-600">
          {getErrorMessage(dashboardQuery.error)}
        </div>
      ) : (
        <>
          {/* 4 Executive KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Doanh thu thuần (trước VAT)</span>
                <BarChart3 className="w-4 h-4 text-[#EA580C]" />
              </div>
              <div className="font-mono-tech text-2xl font-bold text-[#0F141B]">
                {formatVnd(data.summary.actualNetRevenueExclVat)}
              </div>
              <div className="text-[11px] text-slate-500">
                {data.summary.issuedInvoiceCount} hóa đơn · VAT thu hộ:{' '}
                <span className="font-mono-tech font-semibold text-slate-700">
                  {formatVnd(data.summary.vatCollectedTotal)}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0F141B] text-white border border-[#1E293B] p-5 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>Lãi ròng thực tế (NetProfit)</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="font-mono-tech text-2xl font-bold text-emerald-400">
                {formatVnd(data.summary.netProfitTotal)}
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <Badge tone="emerald">Biên lãi: {data.summary.netProfitMarginPercent}%</Badge>
                {data.summary.claimAdjustmentTotal > 0 && (
                  <span className="text-red-300">
                    Chế tài: -{formatVnd(data.summary.claimAdjustmentTotal)}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Giá vốn & Hoa hồng thợ</span>
                <Award className="w-4 h-4 text-sky-600" />
              </div>
              <div className="font-mono-tech text-2xl font-bold text-[#0F141B]">
                {formatVnd(
                  data.summary.stockPartsCostTotal +
                    data.summary.buyInPartsCostTotal +
                    data.summary.technicianCommissionTotal,
                )}
              </div>
              <div className="text-[11px] text-slate-500 font-mono-tech">
                Kho {formatVnd(data.summary.stockPartsCostTotal)} · BuyIn{' '}
                {formatVnd(data.summary.buyInPartsCostTotal)} · HH{' '}
                {formatVnd(data.summary.technicianCommissionTotal)}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Dư nợ AR / AP hiện tại</span>
                <Wallet className="w-4 h-4 text-amber-600" />
              </div>
              <div className="text-xs space-y-1 pt-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Phải thu (AR · {data.receivablesSummary.openCount}):</span>
                  <span className="font-mono-tech font-bold text-sky-700">
                    {formatVnd(data.receivablesSummary.totalRemainingAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Phải trả (AP · {data.payablesSummary.openCount}):</span>
                  <span className="font-mono-tech font-bold text-amber-700">
                    {formatVnd(data.payablesSummary.totalRemainingAmount)}
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-red-600 font-medium">
                Quá hạn: {data.receivablesSummary.overdueCount} AR ·{' '}
                {data.payablesSummary.overdueCount} AP
              </div>
            </div>
          </div>

          {/* Revenue vs NetProfit Chart + Technician Commission Table */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Pure SVG / Tailwind Grouped Bar Chart */}
            <section className="lg:col-span-6 rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F141B]">
                    Biểu đồ Doanh thu thuần vs. Lãi thực
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Loại trừ VAT đầu ra · khấu trừ giá vốn kho, mua ngoài & hoa hồng thợ
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#0F141B]" />
                    Doanh thu thuần
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                    Lãi thực
                  </span>
                </div>
              </div>

              {data.revenueProfitSeries.length === 0 ? (
                <div className="h-52 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                  Chưa phát sinh hóa đơn trong khoảng thời gian đã chọn.
                </div>
              ) : (
                <div className="rounded-xl bg-slate-50/70 border border-[#E2E6EC] p-4">
                  <div className="h-52 flex items-end justify-around gap-4 border-b border-slate-300 pb-2">
                    {data.revenueProfitSeries.map((pt) => {
                      const revHeight = Math.max(
                        8,
                        Math.round((pt.actualNetRevenueExclVat / maxSeriesVal) * 165),
                      );
                      const profitHeight = Math.max(
                        6,
                        Math.round((Math.max(0, pt.netProfitTotal) / maxSeriesVal) * 165),
                      );
                      return (
                        <div
                          key={pt.periodKey}
                          className="flex flex-col items-center gap-1.5 min-w-[76px]"
                          title={`${pt.periodKey}: ${pt.invoiceCount} HĐ · DT ${formatVnd(pt.actualNetRevenueExclVat)} · Lãi ${formatVnd(pt.netProfitTotal)}`}
                        >
                          <div className="flex items-end gap-2 h-44">
                            <div className="flex flex-col items-center gap-1">
                              <span className="font-mono-tech text-[10px] font-semibold text-slate-700">
                                {formatVnd(pt.actualNetRevenueExclVat)}
                              </span>
                              <div
                                className="w-8 rounded-t-lg bg-[#0F141B] transition-all"
                                style={{ height: `${revHeight}px` }}
                              />
                            </div>
                            <div className="flex flex-col items-center gap-1">
                              <span className="font-mono-tech text-[10px] font-bold text-emerald-700">
                                {formatVnd(pt.netProfitTotal)}
                              </span>
                              <div
                                className="w-8 rounded-t-lg bg-emerald-500 transition-all"
                                style={{ height: `${profitHeight}px` }}
                              />
                            </div>
                          </div>
                          <div className="font-mono-tech text-[11px] font-semibold text-slate-600 pt-1">
                            {pt.periodKey} ({pt.invoiceCount} HĐ)
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            {/* Technician Commission Table */}
            <section className="lg:col-span-6 rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs space-y-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#0F141B]">
                  Bảng Hoa hồng Kỹ thuật viên (Hạng mục đã đạt QC)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chỉ hạch toán cho đầu việc Labor đã nghiệm thu QC & không phải bảo hành làm lại
                </p>
              </div>

              {data.technicianPerformance.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Chưa có dữ liệu hoa hồng kỹ thuật viên.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E2E6EC]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600 font-semibold">
                      <tr>
                        <th className="py-2.5 px-3">Kỹ thuật viên</th>
                        <th className="py-2.5 px-3 text-right">Số việc</th>
                        <th className="py-2.5 px-3 text-right">DT Tiền công</th>
                        <th className="py-2.5 px-3 text-right">Hoa hồng</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EC]">
                      {data.technicianPerformance.map((tech) => (
                        <tr key={tech.technicianId} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">
                              {tech.technicianName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {tech.specialty || 'Kỹ thuật chung'}
                              {tech.warrantyReworkCount > 0
                                ? ` · Rework BH: ${tech.warrantyReworkCount}`
                                : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech font-semibold">
                            {tech.completedTaskCount}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech">
                            {formatVnd(tech.laborRevenueExclVat)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech font-bold text-emerald-700">
                            {formatVnd(tech.commissionEarnedTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Low Stock Parts + Overdue AR/AP */}
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Low Stock Alert Table */}
            <section className="lg:col-span-6 rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PackageMinus className="w-4 h-4 text-red-600" />
                  <h2 className="font-display text-base font-bold text-[#0F141B]">
                    Phụ tùng dưới ngưỡng MinStock ({data.lowStockParts.length})
                  </h2>
                </div>
                <Link
                  to="/app/inventory/purchase-receipts"
                  className="text-xs font-semibold text-[#EA580C] hover:text-[#C2410C]"
                >
                  Lập Phiếu nhập NCC →
                </Link>
              </div>

              {data.lowStockParts.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Toàn bộ phụ tùng đều đạt mức tồn tối thiểu.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E2E6EC]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600 font-semibold">
                      <tr>
                        <th className="py-2.5 px-3">Mã / Tên Phụ tùng</th>
                        <th className="py-2.5 px-3 text-right">Khả dụng</th>
                        <th className="py-2.5 px-3 text-right">Tồn kệ</th>
                        <th className="py-2.5 px-3 text-right">MinStock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EC]">
                      {data.lowStockParts.map((part) => (
                        <tr key={part.partId} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">{part.name}</div>
                            <div className="font-mono-tech text-[11px] text-slate-500">
                              {part.sku} · {part.shelfLocation || '—'}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech font-bold text-red-600">
                            {formatNumber(part.availableQty)} {part.unit}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech">
                            {formatNumber(part.onHandQty)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono-tech text-slate-600">
                            {formatNumber(part.minStock)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Overdue AR & AP Aging */}
            <section className="lg:col-span-6 rounded-2xl bg-white border border-[#E2E6EC] p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="font-display text-base font-bold text-[#0F141B]">
                  Tuổi nợ Quá hạn (AR / AP Aging)
                </h2>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl border border-red-200 bg-red-50/40 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-red-900">
                    <span>Phải thu quá hạn ({data.overdueReceivables.length})</span>
                    <Link to="/app/finance/receivables" className="text-[#EA580C] hover:underline">
                      Mở Sổ AR →
                    </Link>
                  </div>
                  {data.overdueReceivables.length === 0 ? (
                    <div className="text-xs text-slate-500">Không có khoản AR quá hạn.</div>
                  ) : (
                    data.overdueReceivables.map((ar) => (
                      <div
                        key={ar.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white border border-red-100 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {ar.arNumber} · {ar.customerName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {ar.roNumber} · Hạn {formatDate(ar.dueDate)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-tech font-bold text-red-700">
                            {formatVnd(ar.remainingAmount)}
                          </div>
                          <Badge tone="red">Trễ {ar.daysOverdue} ngày</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-950">
                    <span>Phải trả NCC quá hạn ({data.overduePayables.length})</span>
                    <Link to="/app/finance/payables" className="text-[#EA580C] hover:underline">
                      Mở Sổ AP →
                    </Link>
                  </div>
                  {data.overduePayables.length === 0 ? (
                    <div className="text-xs text-slate-500">Không có khoản AP quá hạn.</div>
                  ) : (
                    data.overduePayables.map((ap) => (
                      <div
                        key={ap.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white border border-amber-100 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {ap.apNumber} · {ap.supplierName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Hạn TT {formatDate(ap.dueDate)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-tech font-bold text-amber-800">
                            {formatVnd(ap.remainingAmount)}
                          </div>
                          <Badge tone="red">Trễ {ap.daysOverdue} ngày</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
