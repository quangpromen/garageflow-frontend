import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Boxes,
  EyeOff,
  History,
  MapPin,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { getErrorMessage } from '@/shared/api/problemDetails';
import { hasWeightedAvgCost, type PartCatalogItemDto } from '@/shared/types/api';
import { Badge, Button, EmptyState, Pagination, TableSkeleton } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatNumber, formatVnd } from '@/shared/utils/format';
import { useAuth } from '../auth/AuthContext';
import {
  canAdjustPartStock,
  canManageInventoryCatalog,
  canViewStockLedger,
  canViewWac,
} from '../config/rbac';
import { getParts } from './inventoryApi';
import { PartFormModal } from './PartFormModal';
import { PartLedgerModal } from './PartLedgerModal';
import { StockAdjustmentModal } from './StockAdjustmentModal';

const PART_CATEGORIES = [
  'Dầu nhớt',
  'Lọc & Bảo dưỡng',
  'Hệ thống Phanh',
  'Hệ thống Treo & Gầm',
  'Động cơ & Truyền động',
  'Điều hòa & Làm mát',
  'Điện & Ắc quy',
  'Hệ thống Đánh lửa',
  'Dung dịch',
  'Ngoại thất & Đèn',
];

export function PartsCatalogPage() {
  const { user } = useAuth();
  const showWacColumn = user ? canViewWac(user.role) : false;
  const canManage = user ? canManageInventoryCatalog(user.role) : false;
  const canLedger = user ? canViewStockLedger(user.role) : false;
  const canAdjust = user ? canAdjustPartStock(user.role) : false;

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPart, setEditingPart] = useState<PartCatalogItemDto | null>(null);
  const [ledgerPart, setLedgerPart] = useState<PartCatalogItemDto | null>(null);
  const [adjustPart, setAdjustPart] = useState<PartCatalogItemDto | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const partsQuery = useQuery({
    queryKey: [
      'erp',
      user?.role,
      'parts',
      debouncedSearch,
      category,
      lowStockOnly,
      activeFilter,
      page,
    ],
    queryFn: () =>
      getParts({
        search: debouncedSearch,
        category,
        lowStockOnly,
        isActive: activeFilter === 'all' ? '' : activeFilter === 'active',
        page,
        pageSize: 12,
      }),
  });

  // Lightweight query to keep exact count of low-stock alerts visible in the filter button
  const lowStockCountQuery = useQuery({
    queryKey: ['erp', user?.role, 'parts-low-stock-count'],
    queryFn: () => getParts({ lowStockOnly: true, page: 1, pageSize: 1 }),
  });

  function openCreate() {
    setEditingPart(null);
    setFormOpen(true);
  }

  function openEdit(part: PartCatalogItemDto) {
    setEditingPart(part);
    setFormOpen(true);
  }

  const data = partsQuery.data;
  const lowStockCount = lowStockCountQuery.data?.totalCount ?? 0;

  return (
    <div className="space-y-5">
      {/* Physical DTO Masking Indicator Banner (AI-RULE-06) */}
      {showWacColumn ? (
        <div className="rounded-xl border border-orange-200 bg-orange-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A3412]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#EA580C] shrink-0" />
            <span>
              <strong>Chế độ Chủ Gara (Admin):</strong> API đang trả về trường{' '}
              <code className="font-mono-tech bg-white/80 px-1.5 py-0.5 rounded border border-orange-200">
                weightedAvgCost
              </code>{' '}
              (Giá vốn bình quân gia quyền WAC). Thử chuyển sang <strong>Cố vấn DV</strong> trên
              thanh Demo Switcher để kiểm chứng tách DTO!
            </span>
          </div>
          <Badge tone="orange">AI-RULE-06 · Full Admin DTO</Badge>
        </div>
      ) : (
        <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-sky-900">
          <div className="flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-sky-700 shrink-0" />
            <span>
              <strong>Physical DTO Masking (AI-RULE-06):</strong> Vai trò hiện tại không được phép
              xem giá vốn nhập. Backend .NET đã loại bỏ hoàn toàn trường{' '}
              <code className="font-mono-tech bg-white/80 px-1.5 py-0.5 rounded border border-sky-200">
                weightedAvgCost
              </code>{' '}
              ngay từ JSON response (không ẩn bằng CSS).
            </span>
          </div>
          <Badge tone="sky">Đã ẩn Giá vốn ở tầng API</Badge>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] p-4 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm mã SKU, OEM, tên phụ tùng..."
              className="w-full h-9.5 pl-9 pr-3 rounded-lg border border-[#E2E6EC] bg-white text-sm focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Lọc theo danh mục"
            className="h-9.5 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm text-slate-700 focus:outline-none focus:border-[#EA580C]"
          >
            <option value="">Tất cả danh mục</option>
            {PART_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value as 'all' | 'active' | 'inactive');
              setPage(1);
            }}
            aria-label="Lọc trạng thái kinh doanh"
            className="h-9.5 px-3 rounded-lg border border-[#E2E6EC] bg-white text-sm text-slate-700 focus:outline-none focus:border-[#EA580C]"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang kinh doanh</option>
            <option value="inactive">Ngưng sử dụng</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setLowStockOnly((prev) => !prev);
              setPage(1);
            }}
            className={cn(
              'inline-flex items-center gap-2 h-9.5 px-3.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer',
              lowStockOnly
                ? 'bg-red-600 text-white border-red-600 shadow-xs'
                : 'bg-amber-50/80 text-amber-900 border-amber-200 hover:bg-amber-100',
            )}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Sắp hết hàng (&lt; MinStock)</span>
            <span
              className={cn(
                'font-mono-tech px-1.5 py-0.5 rounded text-[11px]',
                lowStockOnly ? 'bg-white/20 text-white' : 'bg-amber-200/80 text-amber-950',
              )}
            >
              {lowStockCount}
            </span>
          </button>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link to="/app/inventory/purchase-receipts">
              <Button variant="outline" size="sm">
                <PackagePlus className="w-3.5 h-3.5" />
                Nhập kho NCC
              </Button>
            </Link>
            <Link to="/app/inventory/fulfillment">
              <Button variant="outline" size="sm">
                <Boxes className="w-3.5 h-3.5" />
                Xuất kho RO
              </Button>
            </Link>
            <Button onClick={openCreate}>
              <Plus className="w-4 h-4" />
              Thêm phụ tùng
            </Button>
          </div>
        )}
      </div>

      {/* Parts Table */}
      <div className="bg-white rounded-2xl border border-[#E2E6EC] overflow-hidden shadow-xs">
        {partsQuery.isLoading ? (
          <TableSkeleton rows={8} cols={showWacColumn ? 9 : 8} />
        ) : partsQuery.isError ? (
          <div className="p-6 text-sm text-red-600">{getErrorMessage(partsQuery.error)}</div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={<Package className="w-5 h-5" />}
            title="Không có phụ tùng phù hợp"
            description="Thử xóa bộ lọc sắp hết hàng hoặc đổi từ khóa tìm kiếm SKU / OEM."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-[#E2E6EC] text-[11px] uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 font-semibold">SKU / OEM</th>
                    <th className="py-3 px-4 font-semibold">Tên phụ tùng & Danh mục</th>
                    <th className="py-3 px-4 font-semibold">Vị trí kệ</th>
                    <th className="py-3 px-4 font-semibold text-right">OnHand</th>
                    <th className="py-3 px-4 font-semibold text-right">Reserved</th>
                    <th className="py-3 px-4 font-semibold text-right">Available</th>
                    {showWacColumn && (
                      <th className="py-3 px-4 font-semibold text-right text-[#C2410C] bg-orange-50/60">
                        Giá vốn (WAC)
                      </th>
                    )}
                    <th className="py-3 px-4 font-semibold text-right">Giá bán niêm yết</th>
                    {canManage && <th className="py-3 px-4 font-semibold text-right">Thao tác</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6EC]">
                  {data.items.map((part) => (
                    <tr
                      key={part.id}
                      className={cn(
                        'hover:bg-slate-50/70 transition-colors',
                        part.isLowStock && 'bg-red-50/25',
                      )}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono-tech text-xs font-bold text-[#0F141B]">
                          {part.sku}
                        </div>
                        {part.oemCode && (
                          <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                            OEM: {part.oemCode}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 min-w-[230px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-slate-900">{part.name}</span>
                          {!part.isActive && <Badge tone="neutral">Ngưng</Badge>}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                          <span>{part.category}</span>
                          <span>·</span>
                          <span>ĐVT: {part.unit}</span>
                          <span>·</span>
                          <span className="font-mono-tech">Min: {formatNumber(part.minStock)}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {part.shelfLocation ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 border border-[#E2E6EC] px-2 py-1 font-mono-tech text-xs font-semibold text-slate-700">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {part.shelfLocation}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono-tech font-semibold text-slate-800 whitespace-nowrap">
                        {formatNumber(part.onHandQty)}
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono-tech whitespace-nowrap">
                        <span
                          className={cn(
                            'font-semibold',
                            part.reservedQty > 0 ? 'text-amber-700' : 'text-slate-400',
                          )}
                        >
                          {formatNumber(part.reservedQty)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              'font-mono-tech text-sm font-bold',
                              part.isLowStock || part.availableQty <= 1
                                ? 'text-red-600'
                                : 'text-emerald-700',
                            )}
                          >
                            {formatNumber(part.availableQty)}
                          </span>
                          {part.isLowStock && (
                            <Badge tone="red" className="text-[10px] py-0">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              Dưới MinStock
                            </Badge>
                          )}
                        </div>
                      </td>

                      {showWacColumn && (
                        <td className="py-3.5 px-4 text-right font-mono-tech font-bold text-[#C2410C] bg-orange-50/40 whitespace-nowrap">
                          {hasWeightedAvgCost(part) ? formatVnd(part.weightedAvgCost) : '—'}
                        </td>
                      )}

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="font-mono-tech font-semibold text-slate-900">
                          {formatVnd(part.defaultSellPrice)}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono-tech">
                          VAT {part.defaultVatRate}%
                        </div>
                      </td>

                      {canManage && (
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {canLedger && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setLedgerPart(part)}
                              >
                                <History className="w-3.5 h-3.5" />
                                Thẻ kho
                              </Button>
                            )}
                            {canAdjust && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setAdjustPart(part)}
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                Kiểm kê
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => openEdit(part)}>
                              <Pencil className="w-3.5 h-3.5" />
                              Sửa
                            </Button>
                          </div>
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

      <PartFormModal
        open={formOpen}
        editingPart={editingPart}
        onClose={() => setFormOpen(false)}
      />

      <PartLedgerModal part={ledgerPart} onClose={() => setLedgerPart(null)} />

      <StockAdjustmentModal part={adjustPart} onClose={() => setAdjustPart(null)} />
    </div>
  );
}
