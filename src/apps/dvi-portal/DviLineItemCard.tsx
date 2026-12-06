import type { DviQuoteLineItemDto, LineItemType } from '@/shared/types/api';
import { cn } from '@/shared/utils/cn';
import { formatNumber, formatVnd } from '@/shared/utils/format';

const LINE_TYPE_LABEL: Record<LineItemType, string> = {
  StockPart: 'Phụ tùng kho',
  BuyInPart: 'Phụ tùng đặt ngoài',
  Labor: 'Tiền công',
};

const APPROVAL_LABEL: Record<DviQuoteLineItemDto['approvalStatus'], { text: string; cls: string }> = {
  Pending: { text: 'Chờ duyệt', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  Approved: { text: 'Đã duyệt', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  Declined: { text: 'Đã từ chối', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  Cancelled: { text: 'Đã hủy', cls: 'bg-red-50 text-red-700 border-red-200' },
};

interface DviLineItemCardProps {
  item: DviQuoteLineItemDto;
  canEdit: boolean;
  isSelected: boolean;
  onToggle: (itemId: string) => void;
  onOpenImage: (url: string, title: string) => void;
}

export function DviLineItemCard({
  item,
  canEdit,
  isSelected,
  onToggle,
  onOpenImage,
}: DviLineItemCardProps) {
  const isFree = item.totalAmount === 0;
  const approvalMeta = APPROVAL_LABEL[item.approvalStatus];

  return (
    <article
      className={cn(
        'rounded-2xl border bg-white p-4 transition-all',
        canEdit && !isSelected
          ? 'border-slate-200 opacity-70 bg-slate-50/70'
          : item.dviRiskLevel === 'Red'
            ? 'border-red-200 shadow-xs'
            : item.dviRiskLevel === 'Yellow'
              ? 'border-amber-200 shadow-xs'
              : 'border-emerald-200 shadow-xs',
      )}
    >
      <div className="flex items-start gap-3">
        {/* Selection / Mandatory Control */}
        {canEdit ? (
          item.isMandatory ? (
            <div
              className="mt-0.5 h-6 w-6 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0"
              title="Hạng mục an toàn bắt buộc"
              aria-label="Hạng mục bắt buộc đã chọn"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ) : (
            <button
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              aria-label={`${isSelected ? 'Bỏ chọn' : 'Chọn'} ${item.itemName}`}
              onClick={() => onToggle(item.id)}
              className={cn(
                'mt-0.5 h-6 w-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer',
                isSelected
                  ? 'bg-[#0F141B] border-[#0F141B] text-white'
                  : 'bg-white border-slate-300 text-transparent hover:border-slate-500',
              )}
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )
        ) : (
          <span
            className={cn(
              'mt-0.5 inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold shrink-0',
              approvalMeta.cls,
            )}
          >
            {approvalMeta.text}
          </span>
        )}

        {/* Main Item Body */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                  {LINE_TYPE_LABEL[item.lineItemType]}
                </span>
                {item.isMandatory && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                    Bắt buộc an toàn
                  </span>
                )}
                {!item.isMandatory && canEdit && !isSelected && (
                  <span className="inline-flex items-center rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    Đã bỏ chọn
                  </span>
                )}
                {item.fulfillmentStatus === 'Shortage' && (
                  <span className="inline-flex items-center rounded-md bg-red-50 border border-red-200 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                    Đang điều phối đặt hàng
                  </span>
                )}
              </div>

              <h4 className="font-display text-sm sm:text-[15px] font-bold text-[#0F141B] leading-snug">
                {item.itemName}
              </h4>
              <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                {item.itemCode} · SL: {formatNumber(item.quantity)} {item.unit}
              </div>
            </div>

            {/* Price Summary */}
            <div className="text-right shrink-0">
              <div
                className={cn(
                  'font-mono-tech text-sm sm:text-base font-bold',
                  isFree ? 'text-emerald-700' : 'text-[#0F141B]',
                )}
              >
                {isFree ? 'Miễn phí' : formatVnd(item.totalAmount)}
              </div>
              {!isFree && (
                <div className="font-mono-tech text-[11px] text-slate-500 mt-0.5">
                  ĐG {formatVnd(item.unitPriceSnapshot)} · VAT {item.vatRate}%
                </div>
              )}
              {item.discountPercent > 0 && (
                <div className="text-[11px] font-medium text-emerald-700">
                  Giảm {item.discountPercent}% (-{formatVnd(item.discountAmount)})
                </div>
              )}
            </div>
          </div>

          {/* Warranty Badge */}
          {(item.warrantyMonths > 0 || item.warrantyKm > 0) && (
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1 text-[11px] font-medium text-sky-800">
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Bảo hành:{' '}
              {item.warrantyMonths > 0 ? `${item.warrantyMonths} tháng` : ''}
              {item.warrantyMonths > 0 && item.warrantyKm > 0 ? ' hoặc ' : ''}
              {item.warrantyKm > 0 ? `${formatNumber(item.warrantyKm)} km` : ''}
            </div>
          )}

          {/* Technician Finding Note */}
          {item.dviFindingNote && (
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">Ghi chú kỹ thuật viên: </span>
              {item.dviFindingNote}
            </div>
          )}

          {/* DVI Evidence Media */}
          {item.media && item.media.length > 0 && (
            <div className="pt-1 flex flex-wrap gap-2">
              {item.media.map((m) =>
                m.mediaType === 'Video' ? (
                  m.url ? (
                    <video
                      key={m.id}
                      src={m.url}
                      controls
                      preload="metadata"
                      className="w-full max-w-xs rounded-xl border border-slate-200 bg-black"
                    />
                  ) : null
                ) : (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      m.url &&
                      onOpenImage(m.url, m.caption || `${item.itemName} — Ảnh khám xe`)
                    }
                    className="group relative flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pr-2.5 hover:border-[#EA580C] transition-colors cursor-pointer text-left max-w-full"
                  >
                    {m.url && (
                      <img
                        src={m.url}
                        alt={m.caption || item.itemName}
                        className="h-14 w-20 rounded-lg object-cover bg-slate-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-800 truncate max-w-[170px]">
                        {m.caption || 'Ảnh bằng chứng lỗi'}
                      </div>
                      <div className="text-[10px] font-medium text-[#EA580C] mt-0.5">
                        Chạm để phóng to
                      </div>
                    </div>
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
