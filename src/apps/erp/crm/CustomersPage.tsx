import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Search, Users } from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { CustomerDto, CustomerType } from '@/shared/types/api';
import { Badge, Button, EmptyState, Pagination, TableSkeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { canManageCustomers } from '../config/rbac';
import { getCustomers } from './crmApi';
import { CustomerDetailModal } from './CustomerDetailModal';
import { CustomerFormModal } from './CustomerFormModal';

const TYPE_TABS: Array<{ value: CustomerType | ''; label: string }> = [
  { value: '', label: 'Tất cả' },
  { value: 'Individual', label: 'Cá nhân' },
  { value: 'Corporate', label: 'Doanh nghiệp' },
  { value: 'Insurance', label: 'Bảo hiểm' },
];

const CUSTOMER_TYPE_BADGE: Record<
  CustomerType,
  { label: string; tone: 'neutral' | 'sky' | 'orange' }
> = {
  Individual: { label: 'Cá nhân', tone: 'neutral' },
  Corporate: { label: 'Doanh nghiệp', tone: 'sky' },
  Insurance: { label: 'Bảo hiểm', tone: 'orange' },
};

export function CustomersPage() {
  const { user } = useAuth();
  const canEdit = user ? canManageCustomers(user.role) : false;

  const [typeFilter, setTypeFilter] = useState<CustomerType | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [detailCustomerId, setDetailCustomerId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerDto | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const customersQuery = useQuery({
    queryKey: ['erp', user?.role, 'customers', typeFilter, debouncedSearch, page],
    queryFn: () =>
      getCustomers({
        type: typeFilter,
        search: debouncedSearch,
        page,
        pageSize: 10,
      }),
  });

  function openCreate() {
    setEditingCustomer(null);
    setFormOpen(true);
  }

  function openEdit(customer: CustomerDto) {
    setEditingCustomer(customer);
    setFormOpen(true);
  }

  const data = customersQuery.data;

  return (
    <div className="space-y-5">
      {/* Toolbar & Filter Tabs */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 border border-[#E2E6EC]">
            {TYPE_TABS.map((tab) => {
              const active = typeFilter === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => {
                    setTypeFilter(tab.value);
                    setPage(1);
                  }}
                  className={cn(
                    'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                    active
                      ? 'bg-[#0F141B] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search & Create Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm tên, SĐT, mã KH, MST..."
                className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
              />
            </div>

            {canEdit && (
              <Button onClick={openCreate}>
                <Plus className="w-4 h-4" />
                Thêm khách hàng
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs">
        {customersQuery.isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : customersQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(customersQuery.error)}</div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="Không có khách hàng phù hợp"
            description="Thử thay đổi bộ lọc nhóm khách hàng hoặc từ khóa tìm kiếm."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Mã KH</th>
                    <th className="py-3 px-4 font-semibold">Khách hàng</th>
                    <th className="py-3 px-4 font-semibold">Liên hệ</th>
                    <th className="py-3 px-4 font-semibold text-center">Số xe</th>
                    <th className="py-3 px-4 font-semibold text-right">Công nợ / Hạn mức</th>
                    <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {data.items.map((c) => {
                    const typeInfo = CUSTOMER_TYPE_BADGE[c.customerType];
                    const hasDebt = c.currentReceivableBalance > 0;
                    const ratio =
                      c.creditLimit > 0
                        ? Math.min(100, Math.round((c.currentReceivableBalance / c.creditLimit) * 100))
                        : 0;

                    return (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 font-mono-tech text-xs font-semibold text-slate-600 whitespace-nowrap">
                          {c.code}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-[#0F141B]">{c.fullName}</span>
                            <Badge tone={typeInfo.tone}>{typeInfo.label}</Badge>
                          </div>
                          {c.taxCode && (
                            <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                              MST: {c.taxCode}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-mono-tech text-xs font-semibold text-slate-800">
                            {c.phone}
                          </div>
                          {c.email && (
                            <div className="text-xs text-slate-500 truncate max-w-[200px]">
                              {c.email}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center justify-center h-6 min-w-6 px-2 rounded-full bg-slate-100 font-mono-tech text-xs font-bold text-slate-800">
                            {c.vehicleCount}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div
                            className={cn(
                              'font-mono-tech text-xs font-bold',
                              hasDebt ? 'text-red-600' : 'text-slate-700',
                            )}
                          >
                            {formatVnd(c.currentReceivableBalance)}
                          </div>
                          {c.creditLimit > 0 ? (
                            <div className="mt-1 flex flex-col items-end gap-1">
                              <span className="font-mono-tech text-[11px] text-slate-500">
                                / {formatVnd(c.creditLimit)} ({c.paymentTermDays}d)
                              </span>
                              <div className="w-24 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={cn(
                                    'h-full rounded-full',
                                    ratio >= 85
                                      ? 'bg-red-500'
                                      : ratio >= 50
                                        ? 'bg-amber-500'
                                        : 'bg-emerald-500',
                                  )}
                                  style={{ width: `${ratio}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400">Thanh toán ngay</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDetailCustomerId(c.id)}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Chi tiết
                            </Button>
                            {canEdit && (
                              <Button variant="ghost" size="sm" onClick={() => openEdit(c)}>
                                <Pencil className="w-3.5 h-3.5" />
                                Sửa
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

            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalCount={data.totalCount}
              pageSize={data.pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <CustomerDetailModal
        customerId={detailCustomerId}
        onClose={() => setDetailCustomerId(null)}
      />

      <CustomerFormModal
        open={formOpen}
        editingCustomer={editingCustomer}
        onClose={() => setFormOpen(false)}
      />
    </div>
  );
}
