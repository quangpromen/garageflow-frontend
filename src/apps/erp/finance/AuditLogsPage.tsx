import { Fragment, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Code2, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import {
  Badge,
  Button,
  EmptyState,
  Pagination,
  TableSkeleton,
} from '@/shared/ui';
import { formatDateTime } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { getAuditLogs } from './financeApi';

function formatJsonPretty(raw: string | null): string {
  if (!raw) return '(Không có dữ liệu)';
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

export function AuditLogsPage() {
  const { user } = useAuth();

  const [action, setAction] = useState('');
  const [entityName, setEntityName] = useState('');
  const [entityId, setEntityId] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const logsQuery = useQuery({
    queryKey: ['erp', user?.role, 'audit-logs', { action, entityName, entityId, page }],
    queryFn: () =>
      getAuditLogs({
        action,
        entityName,
        entityId,
        page,
        pageSize: 20,
      }),
  });

  const items = logsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* AI-RULE-12 Notice */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center gap-2 text-xs text-slate-700 shadow-2xs">
        <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0" />
        <span>
          <strong>Nhật ký Kiểm toán Bất biến (AI-RULE-12 · Admin Only):</strong> Bảng{' '}
          <code className="font-mono-tech">audit_logs</code> chỉ cho phép ghi nối thêm
          (Append-only), ghi lại toàn bộ thay đổi nhạy cảm kèm{' '}
          <code className="font-mono-tech">OldValues / NewValues</code> JSON và lý do thực hiện.
        </span>
      </div>

      {/* Filter Bar */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              placeholder="Lọc Action (vd: INVOICE_VOIDED, AR_WRITEOFF)..."
              className="w-full h-9 rounded-xl border border-[#E2E6EC] bg-slate-50/70 pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20 focus:border-[#EA580C] focus:bg-white"
            />
          </div>

          <input
            type="text"
            value={entityName}
            onChange={(e) => {
              setEntityName(e.target.value);
              setPage(1);
            }}
            placeholder="EntityName (vd: RepairOrder, Invoice)..."
            className="h-9 rounded-xl border border-[#E2E6EC] bg-slate-50/70 px-3 text-xs min-w-[200px]"
          />

          <input
            type="text"
            value={entityId}
            onChange={(e) => {
              setEntityId(e.target.value);
              setPage(1);
            }}
            placeholder="EntityId (UUID)..."
            className="h-9 rounded-xl border border-[#E2E6EC] bg-slate-50/70 px-3 text-xs font-mono-tech min-w-[180px]"
          />

          {(action || entityName || entityId) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAction('');
                setEntityName('');
                setEntityId('');
                setPage(1);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Đặt lại
            </Button>
          )}
        </div>

        <div className="text-xs text-slate-500">
          Tổng bản ghi:{' '}
          <strong className="font-mono-tech text-slate-900">
            {logsQuery.data?.totalCount ?? 0}
          </strong>
        </div>
      </section>

      {/* Audit Log Table */}
      <section className="rounded-2xl bg-white border border-[#E2E6EC] shadow-xs overflow-hidden">
        {logsQuery.isLoading ? (
          <div className="p-5">
            <TableSkeleton rows={6} cols={6} />
          </div>
        ) : logsQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(logsQuery.error)}</div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="w-5 h-5" />}
            title="Không tìm thấy bản ghi kiểm toán"
            description="Thử xóa bộ lọc để xem toàn bộ lịch sử Audit Logs của hệ thống."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-[#E2E6EC] text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3.5 px-4">ID / Thời gian</th>
                    <th className="py-3.5 px-4">Tác nhân</th>
                    <th className="py-3.5 px-4">Hành động (Action)</th>
                    <th className="py-3.5 px-4">Thực thể & ID</th>
                    <th className="py-3.5 px-4">Lý do</th>
                    <th className="py-3.5 px-4 text-right">Dữ liệu JSON</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {items.map((log) => {
                    const isExpanded = expandedId === log.id;
                    return (
                      <Fragment key={log.id}>
                        <tr className="hover:bg-slate-50/60 align-top">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-mono-tech font-bold text-[#0F141B]">
                              #{log.id}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {formatDateTime(log.createdAt)}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{log.actorName}</div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <Badge tone={log.actorRole === 'Admin' ? 'orange' : 'slate'}>
                                {log.actorRole}
                              </Badge>
                              {log.ipAddress && (
                                <span className="font-mono-tech text-[10px] text-slate-400">
                                  {log.ipAddress}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center rounded-lg bg-[#0F141B] text-white px-2.5 py-1 font-mono-tech text-[11px] font-semibold">
                              {log.action}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-800">{log.entityName}</div>
                            <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5 break-all max-w-[200px]">
                              {log.entityId}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-slate-700 max-w-xs">
                            {log.reason || <span className="text-slate-400">—</span>}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <Button
                              size="sm"
                              variant={isExpanded ? 'secondary' : 'outline'}
                              onClick={() => setExpandedId(isExpanded ? null : log.id)}
                            >
                              <Code2 className="w-3.5 h-3.5" />
                              {isExpanded ? 'Ẩn JSON' : 'Xem Diff JSON'}
                            </Button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-slate-50/90">
                            <td colSpan={6} className="p-4">
                              <div className="grid md:grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                    OldValues (Trước thay đổi)
                                  </div>
                                  <pre className="rounded-xl bg-[#0F141B] text-slate-200 p-3 font-mono-tech text-[11px] overflow-x-auto max-h-64">
                                    {formatJsonPretty(log.oldValues)}
                                  </pre>
                                </div>
                                <div className="space-y-1.5">
                                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                                    NewValues (Sau thay đổi)
                                  </div>
                                  <pre className="rounded-xl bg-[#0F141B] text-emerald-300 p-3 font-mono-tech text-[11px] overflow-x-auto max-h-64">
                                    {formatJsonPretty(log.newValues)}
                                  </pre>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {logsQuery.data && (
              <Pagination
                page={page}
                totalPages={logsQuery.data.totalPages}
                totalCount={logsQuery.data.totalCount}
                pageSize={logsQuery.data.pageSize}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </section>
    </div>
  );
}
