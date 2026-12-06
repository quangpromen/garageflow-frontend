import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Car, ExternalLink, Pencil, Plus, Search } from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import type { CustomerType, VehicleDto } from '@/shared/types/api';
import {
  Badge,
  Button,
  EmptyState,
  LicensePlateBadge,
  Pagination,
  TableSkeleton,
} from '@/shared/ui';
import { formatDate, formatOdo } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import { canManageVehicles } from '../config/rbac';
import { getCustomers, getVehicles } from './crmApi';
import { VehicleFormModal } from './VehicleFormModal';

const OWNER_TYPE_BADGE: Record<
  CustomerType,
  { label: string; tone: 'neutral' | 'sky' | 'orange' }
> = {
  Individual: { label: 'Cá nhân', tone: 'neutral' },
  Corporate: { label: 'Doanh nghiệp', tone: 'sky' },
  Insurance: { label: 'Bảo hiểm', tone: 'orange' },
};

export function VehiclesPage() {
  const { user } = useAuth();
  const canEdit = user ? canManageVehicles(user.role) : false;

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleDto | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const customersQuery = useQuery({
    queryKey: ['erp', user?.role, 'customers-filter'],
    queryFn: () => getCustomers({ page: 1, pageSize: 100 }),
  });

  const vehiclesQuery = useQuery({
    queryKey: ['erp', user?.role, 'vehicles', customerId, debouncedSearch, page],
    queryFn: () =>
      getVehicles({
        customerId: customerId || undefined,
        search: debouncedSearch,
        page,
        pageSize: 10,
      }),
  });

  function openCreate() {
    setEditingVehicle(null);
    setFormOpen(true);
  }

  function openEdit(vehicle: VehicleDto) {
    setEditingVehicle(vehicle);
    setFormOpen(true);
  }

  const data = vehiclesQuery.data;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
          <div className="relative sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm biển số, hãng xe, VIN, chủ xe..."
              className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <select
            value={customerId}
            onChange={(e) => {
              setCustomerId(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo chủ xe"
            className="h-9.5 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm text-slate-700 focus:outline-none focus:border-[#EA580C] sm:max-w-xs"
          >
            <option value="">Tất cả chủ sở hữu</option>
            {(customersQuery.data?.items ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} ({c.code})
              </option>
            ))}
          </select>
        </div>

        {canEdit && (
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" />
            Thêm hồ sơ xe
          </Button>
        )}
      </div>

      {/* Vehicles Table */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs">
        {vehiclesQuery.isLoading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : vehiclesQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(vehiclesQuery.error)}</div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<Car className="w-5 h-5" />}
            title="Không tìm thấy hồ sơ xe"
            description="Thử thay đổi bộ lọc chủ xe hoặc từ khóa biển số / dòng xe."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">Biển số</th>
                    <th className="py-3 px-4 font-semibold">Thông tin Xe</th>
                    <th className="py-3 px-4 font-semibold">Số khung (VIN)</th>
                    <th className="py-3 px-4 font-semibold text-right">ODO hiện tại</th>
                    <th className="py-3 px-4 font-semibold">Chủ sở hữu</th>
                    <th className="py-3 px-4 font-semibold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {data.items.map((v) => {
                    const ownerBadge = OWNER_TYPE_BADGE[v.customerType];
                    return (
                      <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <LicensePlateBadge plate={v.displayPlate} />
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#0F141B]">
                            {v.brand} {v.model}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {v.modelYear ? `Đời ${v.modelYear}` : '—'}
                            {v.color ? ` · Màu ${v.color}` : ''}
                            {v.nextMaintenanceDueDate
                              ? ` · BD: ${formatDate(v.nextMaintenanceDueDate)}`
                              : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono-tech text-xs text-slate-600 whitespace-nowrap">
                          <div>{v.vin || '—'}</div>
                          {v.engineNumber && (
                            <div className="text-[11px] text-slate-400">{v.engineNumber}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-tech font-semibold text-slate-900 whitespace-nowrap">
                          {formatOdo(v.latestOdo)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-slate-900">{v.customerName}</span>
                            <Badge tone={ownerBadge.tone}>{ownerBadge.label}</Badge>
                          </div>
                          <div className="font-mono-tech text-xs text-slate-500 mt-0.5">
                            {v.customerPhone}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link to={`/app/lookup?plate=${encodeURIComponent(v.displayPlate)}`}>
                              <Button variant="outline" size="sm">
                                <ExternalLink className="w-3.5 h-3.5" />
                                Tra cứu BH
                              </Button>
                            </Link>
                            {canEdit && (
                              <Button variant="ghost" size="sm" onClick={() => openEdit(v)}>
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

      <VehicleFormModal
        open={formOpen}
        editingVehicle={editingVehicle}
        onClose={() => setFormOpen(false)}
      />
    </div>
  );
}
