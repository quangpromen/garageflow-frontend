import type {
  ApprovalStatus,
  DviRiskLevel,
  FulfillmentStatus,
  IntakeMediaSlot,
  KanbanStage,
  LaborTaskStatus,
  LineItemType,
  QuoteRevisionStatus,
  RepairOrderStatus,
  StockMovementType,
} from '@/shared/types/api';

type BadgeTone = 'neutral' | 'emerald' | 'amber' | 'red' | 'sky' | 'orange' | 'slate';

export const RO_STATUS_META: Record<RepairOrderStatus, { label: string; tone: BadgeTone }> = {
  Received: { label: 'Tiếp nhận', tone: 'sky' },
  Quoted: { label: 'Đã gửi báo giá', tone: 'amber' },
  Approved: { label: 'Khách đã duyệt', tone: 'emerald' },
  InProgress: { label: 'Đang sửa chữa', tone: 'orange' },
  QC: { label: 'Kiểm tra QC', tone: 'sky' },
  Completed: { label: 'Hoàn tất chờ thu', tone: 'emerald' },
  Paid: { label: 'Đã quyết toán', tone: 'slate' },
  Cancelled: { label: 'Đã hủy', tone: 'red' },
  Expired: { label: 'Hết hạn báo giá', tone: 'neutral' },
};

export const KANBAN_STAGE_META: Record<KanbanStage, { label: string; tone: BadgeTone }> = {
  WaitingQuote: { label: 'Chờ lập báo giá', tone: 'neutral' },
  WaitingApproval: { label: 'Chờ khách duyệt', tone: 'amber' },
  WaitingParts: { label: 'Chờ phụ tùng', tone: 'orange' },
  OnBay: { label: 'Đang trên cầu', tone: 'sky' },
  QualityCheck: { label: 'Kiểm tra QC', tone: 'sky' },
  ReadyForPickup: { label: 'Sẵn sàng giao xe', tone: 'emerald' },
  Closed: { label: 'Đã đóng hồ sơ', tone: 'slate' },
};

export const DVI_RISK_META: Record<DviRiskLevel, { label: string; tone: BadgeTone }> = {
  Red: { label: 'RED · Nguy hiểm', tone: 'red' },
  Yellow: { label: 'YELLOW · Lưu ý', tone: 'amber' },
  Green: { label: 'GREEN · Đạt chuẩn', tone: 'emerald' },
};

export const LINE_TYPE_META: Record<LineItemType, { label: string; tone: BadgeTone }> = {
  StockPart: { label: 'Phụ tùng kho', tone: 'sky' },
  BuyInPart: { label: 'Mua ngoài', tone: 'orange' },
  Labor: { label: 'Tiền công', tone: 'slate' },
};

export const APPROVAL_STATUS_META: Record<ApprovalStatus, { label: string; tone: BadgeTone }> = {
  Pending: { label: 'Chờ duyệt', tone: 'amber' },
  Approved: { label: 'Đã duyệt', tone: 'emerald' },
  Declined: { label: 'Khách từ chối', tone: 'red' },
  Cancelled: { label: 'Đã hủy', tone: 'neutral' },
};

export const FULFILLMENT_STATUS_META: Record<
  FulfillmentStatus,
  { label: string; tone: BadgeTone }
> = {
  NotApplicable: { label: '—', tone: 'neutral' },
  PendingApproval: { label: 'Chờ duyệt', tone: 'neutral' },
  Reserved: { label: 'Đã giữ chỗ kho', tone: 'amber' },
  Shortage: { label: 'Thiếu tồn kho', tone: 'red' },
  OrderedBuyIn: { label: 'Chờ nhận Buy-In', tone: 'sky' },
  Issued: { label: 'Đã xuất kho', tone: 'emerald' },
  ReceivedBuyIn: { label: 'Đã nhận Buy-In', tone: 'emerald' },
  ReturnPending: { label: 'Chờ thủ kho nhận trả', tone: 'amber' },
  Returned: { label: 'Đã hoàn nhập kho', tone: 'neutral' },
};

export const LABOR_STATUS_META: Record<LaborTaskStatus, { label: string; tone: BadgeTone }> = {
  NotApplicable: { label: '—', tone: 'neutral' },
  Assigned: { label: 'Đã giao thợ', tone: 'sky' },
  InProgress: { label: 'Đang làm', tone: 'orange' },
  Completed: { label: 'Thợ báo xong', tone: 'emerald' },
  QcVerified: { label: 'Đạt QC', tone: 'emerald' },
  Rework: { label: 'Làm lại (Rework)', tone: 'red' },
};

export const QUOTE_REVISION_STATUS_META: Record<
  QuoteRevisionStatus,
  { label: string; tone: BadgeTone }
> = {
  Draft: { label: 'Bản nháp', tone: 'neutral' },
  Sent: { label: 'Đã gửi khách', tone: 'amber' },
  Approved: { label: 'Đã duyệt', tone: 'emerald' },
  Declined: { label: 'Từ chối', tone: 'red' },
  Expired: { label: 'Hết hạn', tone: 'neutral' },
  Withdrawn: { label: 'Đã thu hồi', tone: 'neutral' },
};

export const INTAKE_SLOT_LABEL: Record<IntakeMediaSlot, string> = {
  FrontLeft: 'Góc trước trái',
  FrontRight: 'Góc trước phải',
  RearLeft: 'Góc sau trái',
  RearRight: 'Góc sau phải',
  OdoCluster: 'Đồng hồ ODO',
  DamageExtra: 'Ảnh lỗi / Vết trầy thêm',
};

export const STOCK_MOVEMENT_META: Record<
  StockMovementType,
  { label: string; tone: BadgeTone }
> = {
  PurchaseIn: { label: 'Nhập kho NCC', tone: 'emerald' },
  ReserveForRO: { label: 'Giữ chỗ cho RO', tone: 'amber' },
  ReleaseReserve: { label: 'Nhả giữ chỗ', tone: 'sky' },
  IssueToRO: { label: 'Xuất kho cho RO', tone: 'orange' },
  ReturnFromRO: { label: 'Hoàn nhập từ RO', tone: 'sky' },
  AdjustmentIn: { label: 'Kiểm kê tăng (+)', tone: 'emerald' },
  AdjustmentOut: { label: 'Kiểm kê giảm (-)', tone: 'red' },
};
