import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Search, Truck } from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { SupplierDto } from '@/shared/types/api';
import { Badge, Button, EmptyState, Pagination, TableSkeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { canManageInventoryCatalog } from '../config/rbac';
import { getSuppliers } from './inventoryApi';
import { SupplierFormModal } from './SupplierFormModal';

export function SuppliersPage() {
  const { user } = useAuth();
  const canManage = user ? canManageInventoryCatalog(user.role) : false;

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<SupplierDto | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const suppliersQuery = useQuery({
    queryKey: ['erp', user?.role, 'suppliers', debouncedSearch, activeFilter, page],
    queryFn: () =>
      getSuppliers({
        search: debouncedSearch,
        isActive: activeFilter === 'all' ? '' : activeFilter === 'active',
        page,
        pageSize: 10,
      }),
  });

  function openCreate() {
    setEditingSupplier(null);
    setFormOpen(true);
  }

  function openEdit(supplier: SupplierDto) {
    setEditingSupplier(supplier);
    setFormOpen(true);
  }

  const data = suppliersQuery.data;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm mã NCC, tên công ty, SĐT, MST..."
              className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <select
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value as 'all' | 'active' | 'inactive');
              setPage(1);
            }}
            aria-label="Lọc trạng thái nhà cung cấp"
            className="h-9.5 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm text-slate-700 focus:outline-none focus:border-[#EA580C]"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hợp tác</option>
            <option value="inactive">Ngưng hợp tác</option>
          </select>
        </div>

        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Thêm nhà cung cấp
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs">
        {suppliersQuery.isLoading ? (
          <TableSkeleton rows={5} cols={canManage ? 7 : 6} />
        ) : suppliersQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(suppliersQuery.error)}</div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<Truck className="w-5 h-5" />}
            title="Không tìm thấy nhà cung cấp"
            description="Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Mã NCC</th>
                    <th className="py-3 px-4 font-semibold">Nhà cung cấp & MST</th>
                    <th className="py-3 px-4 font-semibold">Liên hệ</th>
                    <th className="py-3 px-4 font-semibold text-center">Hạn nợ</th>
                    <th className="py-3 px-4 font-semibold text-right">Công nợ phải trả (AP)</th>
                    <th className="py-3 px-4 font-semibold">Trạng thái</th>
                    {canManage && <th className="py-3 px-4 font-semibold text-right">Thao tác</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {data.items.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono-tech text-xs font-bold text-slate-700 whitespace-nowrap">
                        {s.code}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#0F141B]">{s.name}</div>
                        {s.taxCode && (
                          <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                            MST: {s.taxCode}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-800 font-medium">{s.contactName || '—'}</div>
                        <div className="font-mono-tech text-xs text-slate-500 mt-0.5">{s.phone}</div>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono-tech text-xs text-slate-700 whitespace-nowrap">
                        {s.paymentTermDays} ngày
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={cn(
                            'font-mono-tech font-bold',
                            s.currentPayableBalance > 0 ? 'text-amber-700' : 'text-slate-600',
                          )}
                        >
                          {formatVnd(s.currentPayableBalance)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {s.isActive ? (
                          <Badge tone="emerald">Đang hợp tác</Badge>
                        ) : (
                          <Badge tone="neutral">Ngưng</Badge>
                        )}
                      </td>
                      {canManage && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
                            <Pencil className="w-3.5 h-3.5" />
                            Sửa
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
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

      <SupplierFormModal
        open={formOpen}
        editingSupplier={editingSupplier}
        onClose={() => setFormOpen(false)}
      />
    </div>
  );
}
