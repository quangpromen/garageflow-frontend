import type {
  DebtStatus,
  InvoiceStatus,
  PayableSourceType,
  PayerType,
  PaymentMethod,
  ReminderStatus,
  ReminderTriggerReason,
} from '@/shared/types/api';

type BadgeTone = 'neutral' | 'orange' | 'sky' | 'emerald' | 'red' | 'amber' | 'slate';

export const INVOICE_STATUS_META: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  Issued: { label: 'Đã phát hành', tone: 'emerald' },
  Voided: { label: 'Đã hủy (Void)', tone: 'red' },
};

export const PAYER_TYPE_META: Record<PayerType, { label: string; tone: BadgeTone }> = {
  VehicleOwner: { label: 'Chủ xe', tone: 'neutral' },
  InsuranceCompany: { label: 'Bảo hiểm', tone: 'sky' },
  CorporateAccount: { label: 'Doanh nghiệp', tone: 'orange' },
};

export const PAYMENT_METHOD_META: Record<PaymentMethod, { label: string; tone: BadgeTone }> = {
  Cash: { label: 'Tiền mặt', tone: 'emerald' },
  BankTransfer: { label: 'Chuyển khoản', tone: 'sky' },
  Card: { label: 'Quẹt thẻ', tone: 'slate' },
  ReceivableCredit: { label: 'Ghi nợ (AR)', tone: 'amber' },
};

export const DEBT_STATUS_META: Record<DebtStatus, { label: string; tone: BadgeTone }> = {
  Unpaid: { label: 'Chưa thanh toán', tone: 'red' },
  Partial: { label: 'Thanh toán 1 phần', tone: 'amber' },
  Paid: { label: 'Đã tất toán', tone: 'emerald' },
};

export const PAYABLE_SOURCE_META: Record<PayableSourceType, { label: string; tone: BadgeTone }> = {
  PurchaseReceipt: { label: 'Nhập kho NCC', tone: 'sky' },
  BuyInPart: { label: 'Mua ngoài RO', tone: 'orange' },
};

export const REMINDER_STATUS_META: Record<ReminderStatus, { label: string; tone: BadgeTone }> = {
  Pending: { label: 'Chờ liên hệ', tone: 'amber' },
  Sent: { label: 'Đã gửi nhắc', tone: 'sky' },
  ConvertedToRO: { label: 'Đã tạo RO mới', tone: 'emerald' },
  Dismissed: { label: 'Đã bỏ qua', tone: 'neutral' },
};

export const REMINDER_TRIGGER_META: Record<
  ReminderTriggerReason,
  { label: string; tone: BadgeTone }
> = {
  SixMonthCycle: { label: 'Chu kỳ 180 ngày', tone: 'orange' },
  MileageDue: { label: 'Đến mốc ODO', tone: 'sky' },
};
