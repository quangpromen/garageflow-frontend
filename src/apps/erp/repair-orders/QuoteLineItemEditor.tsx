import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import type {
  DviRiskLevel,
  LineItemType,
  PartCatalogItemDto,
  QuoteLineItemInput,
  SupplierDto,
} from '@/shared/types/api';
import { Badge, Button } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { formatNumber, formatVnd } from '@/shared/utils/format';
import {
  calculateQuoteLinePreview,
  calculateQuoteTotalsPreview,
} from '@/shared/utils/pricing';

export interface QuoteEditorRow {
  localId: string;
  lineItemType: LineItemType;
  dviRiskLevel: DviRiskLevel;
  isMandatory: boolean;
  isWarrantyRework: boolean;
  partId: string;
  supplierId: string;
  technicianId: string;
  itemCode: string;
  itemName: string;
  dviFindingNote: string;
  unit: string;
  quantity: string;
  estimatedUnitCost: string;
  unitPrice: string;
  discountPercent: string;
  vatRate: string;
  commissionPercent: string;
  warrantyMonths: string;
  warrantyKm: string;
}

export interface TechnicianOption {
  id: string;
  fullName: string;
}

export function createEmptyEditorRow(lineItemType: LineItemType = 'StockPart'): QuoteEditorRow {
  return {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    lineItemType,
    dviRiskLevel: lineItemType === 'Labor' ? 'Yellow' : 'Red',
    isMandatory: false,
    isWarrantyRework: false,
    partId: '',
    supplierId: '',
    technicianId: '',
    itemCode: '',
    itemName: '',
    dviFindingNote: '',
    unit: lineItemType === 'Labor' ? 'Công' : 'Cái',
    quantity: '1',
    estimatedUnitCost: '',
    unitPrice: '0',
    discountPercent: '0',
    vatRate: lineItemType === 'Labor' ? '8' : '10',
    commissionPercent: lineItemType === 'Labor' ? '12' : '0',
    warrantyMonths: lineItemType === 'Labor' ? '0' : '6',
    warrantyKm: lineItemType === 'Labor' ? '0' : '10000',
  };
}

export function mapEditorRowsToInputs(rows: QuoteEditorRow[]): QuoteLineItemInput[] {
  return rows.map((row) => ({
    lineItemType: row.lineItemType,
    dviRiskLevel: row.dviRiskLevel,
    isMandatory: row.isMandatory,
    isWarrantyRework: row.isWarrantyRework,
    partId: row.lineItemType === 'StockPart' && row.partId ? row.partId : null,
    supplierId: row.lineItemType === 'BuyInPart' && row.supplierId ? row.supplierId : null,
    technicianId: row.lineItemType === 'Labor' && row.technicianId ? row.technicianId : null,
    itemCode: row.itemCode.trim() || null,
    itemName: row.itemName.trim(),
    dviFindingNote: row.dviFindingNote.trim() || null,
    unit: row.unit.trim() || 'Cái',
    quantity: Math.max(0.01, Number(row.quantity) || 1),
    estimatedUnitCost:
      row.lineItemType === 'BuyInPart' && row.estimatedUnitCost.trim() !== ''
        ? Math.max(0, Number(row.estimatedUnitCost) || 0)
        : null,
    unitPrice: row.isWarrantyRework ? 0 : Math.max(0, Number(row.unitPrice) || 0),
    discountPercent: Math.min(100, Math.max(0, Number(row.discountPercent) || 0)),
    vatRate: Number(row.vatRate) || 0,
    commissionPercent:
      row.lineItemType === 'Labor' && row.commissionPercent.trim() !== ''
        ? Math.min(100, Math.max(0, Number(row.commissionPercent) || 0))
        : null,
    warrantyMonths: Math.max(0, Math.trunc(Number(row.warrantyMonths) || 0)),
    warrantyKm: Math.max(0, Math.trunc(Number(row.warrantyKm) || 0)),
  }));
}

interface QuoteLineItemEditorProps {
  rows: QuoteEditorRow[];
  onChange: (nextRows: QuoteEditorRow[]) => void;
  parts: PartCatalogItemDto[];
  suppliers: SupplierDto[];
  technicians: TechnicianOption[];
  orderDiscountPercent: number;
  isAdvisorRole: boolean;
  hasAdminDiscountOverride?: boolean;
}

export function QuoteLineItemEditor({
  rows,
  onChange,
  parts,
  suppliers,
  technicians,
  orderDiscountPercent,
  isAdvisorRole,
  hasAdminDiscountOverride = false,
}: QuoteLineItemEditorProps) {
  const partMap = new Map(parts.map((p) => [p.id, p]));

  function updateRow(localId: string, patch: Partial<QuoteEditorRow>) {
    onChange(rows.map((r) => (r.localId === localId ? { ...r, ...patch } : r)));
  }

  function handleSelectPart(localId: string, partId: string) {
    const part = partMap.get(partId);
    if (!part) {
      updateRow(localId, { partId: '' });
      return;
    }
    updateRow(localId, {
      partId: part.id,
      itemCode: part.sku,
      itemName: part.name,
      unit: part.unit,
      unitPrice: String(part.defaultSellPrice),
      vatRate: String(part.defaultVatRate),
      warrantyMonths: String(part.defaultWarrantyMonths),
      warrantyKm: String(part.defaultWarrantyKm),
    });
  }

  function handleChangeType(localId: string, nextType: LineItemType) {
    updateRow(localId, {
      lineItemType: nextType,
      partId: '',
      supplierId: '',
      technicianId: '',
      unit: nextType === 'Labor' ? 'Công' : 'Cái',
      vatRate: nextType === 'Labor' ? '8' : '10',
      commissionPercent: nextType === 'Labor' ? '12' : '0',
      warrantyMonths: nextType === 'Labor' ? '0' : '6',
      warrantyKm: nextType === 'Labor' ? '0' : '10000',
    });
  }

  function addRow(type: LineItemType) {
    onChange([...rows, createEmptyEditorRow(type)]);
  }

  function removeRow(localId: string) {
    onChange(rows.filter((r) => r.localId !== localId));
  }

  const totals = calculateQuoteTotalsPreview(
    rows.map((r) => ({
      quantity: Number(r.quantity) || 0,
      unitPrice: r.isWarrantyRework ? 0 : Number(r.unitPrice) || 0,
      discountPercent: Number(r.discountPercent) || 0,
      vatRate: Number(r.vatRate) || 0,
    })),
    orderDiscountPercent,
  );

  return (
    <div className="space-y-4">
      {/* Quick Add Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-slate-600">
          Danh sách hạng mục ({rows.length} dòng)
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => addRow('StockPart')}>
            <Plus className="w-3.5 h-3.5" />
            + Phụ tùng kho
          </Button>
          <Button size="sm" variant="outline" onClick={() => addRow('BuyInPart')}>
            <Plus className="w-3.5 h-3.5" />
            + Mua ngoài (Buy-In)
          </Button>
          <Button size="sm" variant="outline" onClick={() => addRow('Labor')}>
            <Plus className="w-3.5 h-3.5" />
            + Tiền công KTV
          </Button>
        </div>
      </div>

      {/* Rows */}
      <div className="space-y-3">
        {rows.map((row, index) => {
          const selectedPart = row.partId ? partMap.get(row.partId) : undefined;
          const lineCalc = calculateQuoteLinePreview(
            Number(row.quantity) || 0,
            row.isWarrantyRework ? 0 : Number(row.unitPrice) || 0,
            Number(row.discountPercent) || 0,
            Number(row.vatRate) || 0,
          );

          return (
            <div
              key={row.localId}
              className="rounded-xl border border-[#E2E6EC] bg-slate-50/60 p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tech text-xs font-bold text-slate-500">
                    #{index + 1}
                  </span>
                  <select
                    value={row.lineItemType}
                    onChange={(e) => handleChangeType(row.localId, e.target.value as LineItemType)}
                    className="h-8 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-semibold"
                  >
                    <option value="StockPart">Phụ tùng kho (StockPart)</option>
                    <option value="BuyInPart">Mua ngoài (BuyInPart)</option>
                    <option value="Labor">Tiền công (Labor)</option>
                  </select>

                  <select
                    value={row.dviRiskLevel}
                    onChange={(e) =>
                      updateRow(row.localId, { dviRiskLevel: e.target.value as DviRiskLevel })
                    }
                    className={cn(
                      'h-8 px-2.5 rounded-lg border text-xs font-semibold',
                      row.dviRiskLevel === 'Red'
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : row.dviRiskLevel === 'Yellow'
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700',
                    )}
                  >
                    <option value="Red">RED · Cần làm ngay</option>
                    <option value="Yellow">YELLOW · Nên làm sớm</option>
                    <option value="Green">GREEN · Đạt chuẩn</option>
                  </select>

                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer ml-1">
                    <input
                      type="checkbox"
                      checked={row.isMandatory}
                      onChange={(e) => updateRow(row.localId, { isMandatory: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[#EA580C]"
                    />
                    <span>Bắt buộc</span>
                  </label>

                  {row.lineItemType === 'Labor' && (
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer ml-1">
                      <input
                        type="checkbox"
                        checked={row.isWarrantyRework}
                        onChange={(e) =>
                          updateRow(row.localId, { isWarrantyRework: e.target.checked })
                        }
                        className="h-3.5 w-3.5 accent-[#EA580C]"
                      />
                      <span>Bảo hành lại (0đ)</span>
                    </label>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-xs font-bold text-[#0F141B]">
                    Thành tiền: {formatVnd(lineCalc.lineTotal)}
                  </span>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRow(row.localId)}
                      title="Xóa dòng"
                      className="h-7 w-7 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Type-specific selector */}
              {row.lineItemType === 'StockPart' && (
                <div className="grid sm:grid-cols-12 gap-2.5 items-center">
                  <div className="sm:col-span-8">
                    <select
                      value={row.partId}
                      onChange={(e) => handleSelectPart(row.localId, e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs"
                    >
                      <option value="">-- Chọn phụ tùng trong kho --</option>
                      {parts.map((p) => (
                        <option key={p.id} value={p.id}>
                          [{p.sku}] {p.name} — Khả dụng: {formatNumber(p.availableQty)} {p.unit} (
                          {formatVnd(p.defaultSellPrice)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-4 flex items-center gap-2">
                    {selectedPart ? (
                      <Badge tone={selectedPart.availableQty > 0 ? 'emerald' : 'red'}>
                        Khả dụng: {formatNumber(selectedPart.availableQty)} {selectedPart.unit}
                      </Badge>
                    ) : (
                      <span className="text-[11px] text-slate-400">Chọn mã để tự điền giá</span>
                    )}
                  </div>
                </div>
              )}

              {row.lineItemType === 'BuyInPart' && (
                <div className="grid sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <select
                      value={row.supplierId}
                      onChange={(e) => updateRow(row.localId, { supplierId: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs"
                    >
                      <option value="">-- Chọn Nhà cung cấp mua ngoài --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.code} · {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={row.itemCode}
                      onChange={(e) => updateRow(row.localId, { itemCode: e.target.value })}
                      placeholder="Mã hàng (BUY-...)"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={row.estimatedUnitCost}
                      onChange={(e) =>
                        updateRow(row.localId, { estimatedUnitCost: e.target.value })
                      }
                      placeholder="Giá nhập dự kiến (VNĐ)"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                    />
                  </div>
                </div>
              )}

              {row.lineItemType === 'Labor' && (
                <div className="grid sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <select
                      value={row.technicianId}
                      onChange={(e) => updateRow(row.localId, { technicianId: e.target.value })}
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs"
                    >
                      <option value="">-- Gán Kỹ thuật viên (tùy chọn) --</option>
                      {technicians.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.fullName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      type="text"
                      value={row.itemCode}
                      onChange={(e) => updateRow(row.localId, { itemCode: e.target.value })}
                      placeholder="Mã DV (DV-...)"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={row.commissionPercent}
                      onChange={(e) =>
                        updateRow(row.localId, { commissionPercent: e.target.value })
                      }
                      placeholder="% Hoa hồng thợ"
                      className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                    />
                  </div>
                </div>
              )}

              {/* Common item name, qty, unit price, discount, VAT */}
              <div className="grid sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={row.itemName}
                    onChange={(e) => updateRow(row.localId, { itemName: e.target.value })}
                    placeholder="Tên hạng mục / công việc *"
                    className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={0.01}
                    step={1}
                    value={row.quantity}
                    onChange={(e) => updateRow(row.localId, { quantity: e.target.value })}
                    placeholder="SL"
                    title="Số lượng"
                    className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    disabled={row.isWarrantyRework}
                    value={row.isWarrantyRework ? '0' : row.unitPrice}
                    onChange={(e) => updateRow(row.localId, { unitPrice: e.target.value })}
                    placeholder="Đơn giá bán"
                    title="Đơn giá bán (VNĐ)"
                    className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech disabled:bg-slate-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={row.discountPercent}
                    onChange={(e) => updateRow(row.localId, { discountPercent: e.target.value })}
                    placeholder="CK %"
                    title="Chiết khấu dòng (%)"
                    className="w-full h-9 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                  />
                </div>
                <div className="sm:col-span-2">
                  <select
                    value={row.vatRate}
                    onChange={(e) => updateRow(row.localId, { vatRate: e.target.value })}
                    title="Thuế suất VAT"
                    className="w-full h-9 px-2 rounded-lg border border-[#E2E6EC] bg-white text-xs font-mono-tech"
                  >
                    <option value="0">VAT 0%</option>
                    <option value="8">VAT 8%</option>
                    <option value="10">VAT 10%</option>
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={row.dviFindingNote}
                onChange={(e) => updateRow(row.localId, { dviFindingNote: e.target.value })}
                placeholder="Ghi chú kiểm tra kỹ thuật DVI hiển thị cho khách hàng (tùy chọn)..."
                className="w-full h-8 px-2.5 rounded-lg border border-[#E2E6EC] bg-white text-xs text-slate-600"
              />
            </div>
          );
        })}
      </div>

      {/* Live FR-RO-03 Totals Preview */}
      <div className="rounded-xl border border-[#E2E6EC] bg-[#0F141B] text-white p-4 space-y-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="text-slate-400">Tạm tính trước CK</div>
            <div className="font-mono-tech font-bold text-sm mt-0.5">
              {formatVnd(totals.subtotalAmount)}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Tổng chiết khấu ({totals.effectiveDiscountPercent}%)</div>
            <div className="font-mono-tech font-bold text-sm text-amber-300 mt-0.5">
              -{formatVnd(totals.totalDiscountAmount)}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Thuế VAT (ước tính)</div>
            <div className="font-mono-tech font-bold text-sm mt-0.5">
              {formatVnd(totals.vatAmount)}
            </div>
          </div>
          <div className="sm:text-right">
            <div className="text-slate-400">Tổng thanh toán</div>
            <div className="font-mono-tech font-bold text-base text-[#FB923C] mt-0.5">
              {formatVnd(totals.grandTotalAmount)}
            </div>
          </div>
        </div>

        {totals.exceedsAdvisorLimit && isAdvisorRole && !hasAdminDiscountOverride && (
          <div className="rounded-lg bg-red-500/15 border border-red-400/40 px-3 py-2 flex items-center gap-2 text-xs text-red-200">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>
              Tổng chiết khấu hiệu dụng ({totals.effectiveDiscountPercent}%) vượt trần{' '}
              <strong>5.00%</strong> của Cố vấn Dịch vụ. Bạn vẫn có thể lưu nháp, nhưng cần{' '}
              <strong>Chủ Gara (Admin)</strong> duyệt ngoại lệ trước khi bấm Gửi báo giá!
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
