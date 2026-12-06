import { Link, useParams } from 'react-router-dom';

/**
 * Isolated Mobile-first DVI Customer Approval Portal (Phase 2/3 placeholder).
 * Strictly decoupled from src/apps/erp/* and heavy ERP libraries (TanStack Query,
 * Axios, Sonner, Lucide) so mobile 4G customers only download a minimal chunk.
 */
export default function DviPortalApp() {
  const { token } = useParams<{ token: string }>();

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111827] flex flex-col">
      {/* Compact Mobile-First Header */}
      <header className="bg-[#0F141B] text-white border-b border-white/10 px-4 py-3.5">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[#EA580C] flex items-center justify-center shadow-sm">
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
            <div>
              <div className="font-display font-bold text-sm tracking-tight leading-none">
                GARAGEFLOW DVI
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Cổng Duyệt Báo Giá Khám Xe Trực Tuyến
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-medium text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            4G Light Bundle
          </span>
        </div>
      </header>

      {/* Main Mobile Container */}
      <main className="flex-1 px-4 py-6">
        <div className="max-w-lg mx-auto space-y-4">
          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-orange-50 border border-orange-200 px-2.5 py-1 text-xs font-medium text-[#C2410C]">
              Phase 2 / Phase 3 Readiness
            </div>
            <h1 className="font-display text-xl font-bold text-[#0F141B] mt-3">
              Cổng Khách hàng Duyệt Báo giá (DVI Portal)
            </h1>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Trang này được tách thành một bundle độc lập hoàn toàn qua{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                React.lazy()
              </code>{' '}
              để khách hàng mở bằng mạng di động 4G không cần tải mã nguồn quản trị nội bộ của xưởng.
            </p>

            <div className="mt-4 rounded-xl bg-slate-50 border border-[#E2E6EC] p-3.5">
              <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                Magic Link Token
              </div>
              <div className="font-mono text-xs font-semibold text-[#0F141B] mt-1 break-all">
                {token || '(không có token)'}
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#E2E6EC] p-5 shadow-xs space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#0F141B]">
              Các hạng mục sẽ kích hoạt ở Phase tiếp theo
            </h2>

            <div className="grid gap-2.5 text-xs">
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/70 p-3">
                <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-red-600 shrink-0" />
                <div>
                  <div className="font-semibold text-red-900">
                    RED — Nguy hiểm / Cần làm ngay
                  </div>
                  <div className="text-red-700/90 mt-0.5">
                    Ảnh thực tế 4 góc xe, bằng chứng hư hỏng và các hạng mục an toàn bắt buộc.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
                <div>
                  <div className="font-semibold text-amber-900">
                    YELLOW — Lưu ý / Nên làm sớm
                  </div>
                  <div className="text-amber-800/90 mt-0.5">
                    Khách hàng tự tích chọn hoặc bỏ chọn từng hạng mục và xem tổng tiền VAT tức thời.
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-emerald-600 shrink-0" />
                <div>
                  <div className="font-semibold text-emerald-900">
                    GREEN — Đạt chuẩn / Xác thực 4 số cuối SĐT
                  </div>
                  <div className="text-emerald-800/90 mt-0.5">
                    Chống bấm đúp qua Idempotency-Key và cập nhật Kanban xưởng qua SignalR.
                  </div>
                </div>
              </div>
            </div>
          </section>

          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>GarageFlow Vertical ERP</span>
            <Link
              to="/login"
              className="font-medium text-[#EA580C] hover:text-[#C2410C] transition-colors"
            >
              Về trang Đăng nhập Xưởng →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
