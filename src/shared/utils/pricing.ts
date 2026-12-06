// =============================================================================
// GarageFlow ERP — FR-RO-03 VNĐ Pricing & FR-INV-02 Moving WAC Calculators
// Matches Backend C# MidpointRounding.AwayFromZero formulas 100%.
// =============================================================================

export function roundAwayFromZero(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value >= 0 ? Math.round(value) : -Math.round(-value);
}

export function round2AwayFromZero(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return roundAwayFromZero(value * 100) / 100;
}

export function round4AwayFromZero(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return roundAwayFromZero(value * 10000) / 10000;
}

export interface QuoteLinePreviewResult {
  lineGross: number;
  lineDiscount: number;
  lineNet: number;
  lineVat: number;
  lineTotal: number;
}

export function calculateQuoteLinePreview(
  quantity: number,
  unitPrice: number,
  discountPercent: number,
  vatRate: number,
): QuoteLinePreviewResult {
  const safeQty = Math.max(0, Number.isFinite(quantity) ? quantity : 0);
  const safePrice = Math.max(0, Number.isFinite(unitPrice) ? unitPrice : 0);
  const safeDisc = Math.min(100, Math.max(0, Number.isFinite(discountPercent) ? discountPercent : 0));
  const safeVat = Math.max(0, Number.isFinite(vatRate) ? vatRate : 0);

  const lineGross = roundAwayFromZero(safeQty * safePrice);
  const lineDiscount = roundAwayFromZero(lineGross * (safeDisc / 100));
  const lineNet = lineGross - lineDiscount;
  const lineVat = roundAwayFromZero(lineNet * (safeVat / 100));
  const lineTotal = lineNet + lineVat;

  return { lineGross, lineDiscount, lineNet, lineVat, lineTotal };
}

export interface QuoteTotalsPreviewResult {
  subtotalAmount: number;
  lineDiscountsTotal: number;
  orderDiscountAmount: number;
  totalDiscountAmount: number;
  effectiveDiscountPercent: number;
  vatAmount: number;
  grandTotalAmount: number;
  exceedsAdvisorLimit: boolean;
}

export function calculateQuoteTotalsPreview(
  lines: Array<{
    quantity: number;
    unitPrice: number;
    discountPercent: number;
    vatRate: number;
  }>,
  orderDiscountPercent: number,
): QuoteTotalsPreviewResult {
  const computed = lines.map((l) =>
    calculateQuoteLinePreview(l.quantity, l.unitPrice, l.discountPercent, l.vatRate),
  );

  const subtotalAmount = computed.reduce((sum, x) => sum + x.lineGross, 0);
  const lineDiscountsTotal = computed.reduce((sum, x) => sum + x.lineDiscount, 0);
  const remainingAfterLine = subtotalAmount - lineDiscountsTotal;
  const safeOrderDisc = Math.min(
    100,
    Math.max(0, Number.isFinite(orderDiscountPercent) ? orderDiscountPercent : 0),
  );
  const orderDiscountAmount = roundAwayFromZero(remainingAfterLine * (safeOrderDisc / 100));
  const totalDiscountAmount = lineDiscountsTotal + orderDiscountAmount;

  const effectiveDiscountPercent =
    subtotalAmount === 0 ? 0 : round2AwayFromZero((totalDiscountAmount / subtotalAmount) * 100);

  // Approximate order-level VAT reduction proportionally when orderDiscountPercent > 0
  const vatRaw = computed.reduce((sum, x) => sum + x.lineVat, 0);
  const vatAmount =
    remainingAfterLine > 0 && orderDiscountAmount > 0
      ? roundAwayFromZero(vatRaw * ((remainingAfterLine - orderDiscountAmount) / remainingAfterLine))
      : vatRaw;

  const grandTotalAmount = remainingAfterLine - orderDiscountAmount + vatAmount;

  return {
    subtotalAmount,
    lineDiscountsTotal,
    orderDiscountAmount,
    totalDiscountAmount,
    effectiveDiscountPercent,
    vatAmount,
    grandTotalAmount,
    exceedsAdvisorLimit: effectiveDiscountPercent > 5,
  };
}

export function calculateMovingWacPreview(
  currentOnHandQty: number,
  currentWeightedAvgCost: number,
  importQty: number,
  importUnitCost: number,
): { newOnHandQty: number; newWeightedAvgCost: number; lineTotal: number } {
  const safeOnHand = Math.max(0, currentOnHandQty || 0);
  const safeWac = Math.max(0, currentWeightedAvgCost || 0);
  const safeQty = Math.max(0, importQty || 0);
  const safeCost = Math.max(0, importUnitCost || 0);

  const lineTotal = roundAwayFromZero(safeQty * safeCost);
  const newOnHandQty = safeOnHand + safeQty;
  if (newOnHandQty <= 0) {
    return { newOnHandQty: 0, newWeightedAvgCost: safeCost, lineTotal };
  }

  const totalCurrentValue = safeOnHand * safeWac;
  const totalImportValue = safeQty * safeCost;
  const newWeightedAvgCost = round4AwayFromZero(
    (totalCurrentValue + totalImportValue) / newOnHandQty,
  );

  return { newOnHandQty, newWeightedAvgCost, lineTotal };
}
