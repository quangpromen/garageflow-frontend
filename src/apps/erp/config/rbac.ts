import type { UserRole } from '@/shared/types/api';

export interface RoleMetadata {
  role: UserRole;
  titleVi: string;
  shortLabelVi: string;
  defaultHomeRoute: string;
  badgeTone: 'orange' | 'sky' | 'emerald' | 'slate';
  dotClass: string;
  pillActiveClass: string;
  description: string;
}

export const ROLE_META: Record<UserRole, RoleMetadata> = {
  Admin: {
    role: 'Admin',
    titleVi: 'Chủ Gara / Giám đốc',
    shortLabelVi: 'Chủ Gara',
    defaultHomeRoute: '/app/lookup',
    badgeTone: 'orange',
    dotClass: 'bg-[#EA580C]',
    pillActiveClass: 'bg-[#EA580C] text-white border-[#EA580C] shadow-xs',
    description: 'Toàn quyền điều hành, xem giá vốn WAC, duyệt chiết khấu >5%, kiểm kê & cầu nâng',
  },
  ServiceAdvisor: {
    role: 'ServiceAdvisor',
    titleVi: 'Cố vấn Dịch vụ',
    shortLabelVi: 'Cố vấn DV',
    defaultHomeRoute: '/app/lookup',
    badgeTone: 'sky',
    dotClass: 'bg-sky-500',
    pillActiveClass: 'bg-sky-600 text-white border-sky-600 shadow-xs',
    description: 'Tiếp nhận xe, lập báo giá RO (trần CK 5%), gửi DVI & điều phối cầu nâng',
  },
  WarehouseKeeper: {
    role: 'WarehouseKeeper',
    titleVi: 'Thủ kho Phụ tùng',
    shortLabelVi: 'Thủ kho',
    defaultHomeRoute: '/app/inventory/parts',
    badgeTone: 'emerald',
    dotClass: 'bg-emerald-500',
    pillActiveClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    description: 'Nhập kho NCC (WAC), xuất kho RO, nhận hàng mua ngoài & sổ cái kho',
  },
  Technician: {
    role: 'Technician',
    titleVi: 'Kỹ thuật viên',
    shortLabelVi: 'Kỹ thuật viên',
    defaultHomeRoute: '/app/workshop/my-tasks',
    badgeTone: 'slate',
    dotClass: 'bg-slate-600',
    pillActiveClass: 'bg-[#0F141B] text-white border-[#0F141B] shadow-xs',
    description: 'Chỉ xem đầu việc kỹ thuật được giao & phụ tùng lắp kèm (ẩn 100% giá tiền)',
  },
};

export const ROLE_HOME_ROUTE: Record<UserRole, string> = {
  Admin: ROLE_META.Admin.defaultHomeRoute,
  ServiceAdvisor: ROLE_META.ServiceAdvisor.defaultHomeRoute,
  WarehouseKeeper: ROLE_META.WarehouseKeeper.defaultHomeRoute,
  Technician: ROLE_META.Technician.defaultHomeRoute,
};

export type NavIconName =
  | 'search'
  | 'users'
  | 'car'
  | 'file-text'
  | 'package'
  | 'package-plus'
  | 'boxes'
  | 'truck'
  | 'kanban'
  | 'wrench'
  | 'clipboard'
  | 'bar-chart'
  | 'receipt'
  | 'arrow-down-left'
  | 'arrow-up-right'
  | 'bell'
  | 'shield';

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  pageTitle: string;
  pageSubtitle: string;
  allowedRoles: readonly UserRole[];
  iconName: NavIconName;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'crm',
    label: 'Tiếp nhận & Lệnh sửa chữa',
    items: [
      {
        id: 'lookup',
        label: 'Tra cứu Biển số',
        path: '/app/lookup',
        pageTitle: 'Tra cứu Nhanh Biển số Xe',
        pageSubtitle: 'Kiểm tra chủ xe, lịch sử ODO, phụ tùng đã thay & hiệu lực bảo hành',
        allowedRoles: ['Admin', 'ServiceAdvisor'],
        iconName: 'search',
      },
      {
        id: 'repair-orders',
        label: 'Lệnh sửa chữa (RO)',
        path: '/app/repair-orders',
        pageTitle: 'Quản lý Lệnh Sửa chữa (RO)',
        pageSubtitle: 'Tiếp nhận xe, ảnh 4 góc MinIO, báo giá DVI, phát sinh & nghiệm thu QC',
        allowedRoles: ['Admin', 'ServiceAdvisor', 'WarehouseKeeper'],
        iconName: 'file-text',
      },
      {
        id: 'customers',
        label: 'Khách hàng',
        path: '/app/customers',
        pageTitle: 'Quản lý Khách hàng',
        pageSubtitle: 'Phân nhóm Cá nhân / Doanh nghiệp / Bảo hiểm & kiểm soát hạn mức công nợ',
        allowedRoles: ['Admin', 'ServiceAdvisor'],
        iconName: 'users',
      },
      {
        id: 'vehicles',
        label: 'Hồ sơ Xe',
        path: '/app/vehicles',
        pageTitle: 'Quản lý Hồ sơ Xe',
        pageSubtitle: 'Chuẩn hóa biển số, số khung VIN, chỉ số ODO & lịch nhắc bảo dưỡng',
        allowedRoles: ['Admin', 'ServiceAdvisor'],
        iconName: 'car',
      },
    ],
  },
  {
    id: 'inventory',
    label: 'Kho & Nhà cung cấp',
    items: [
      {
        id: 'parts',
        label: 'Danh mục Phụ tùng',
        path: '/app/inventory/parts',
        pageTitle: 'Danh mục Kho Phụ tùng',
        pageSubtitle: 'Tồn thực tế (OnHand), Giữ chỗ (Reserved), Khả dụng, Thẻ kho & Kiểm kê',
        allowedRoles: ['Admin', 'ServiceAdvisor', 'WarehouseKeeper'],
        iconName: 'package',
      },
      {
        id: 'fulfillment',
        label: 'Xuất kho & Buy-In',
        path: '/app/inventory/fulfillment',
        pageTitle: 'Điều phối Xuất kho & Mua ngoài RO',
        pageSubtitle: 'Xuất phụ tùng (khóa giá vốn WAC), nhận hàng Buy-In & xác nhận hoàn kho',
        allowedRoles: ['Admin', 'WarehouseKeeper'],
        iconName: 'boxes',
      },
      {
        id: 'purchase-receipts',
        label: 'Nhập kho NCC',
        path: '/app/inventory/purchase-receipts',
        pageTitle: 'Lập Phiếu Nhập kho Nhà cung cấp',
        pageSubtitle: 'Tự động tính lại Giá vốn bình quân (WAC), ghi Stock Ledger & Công nợ AP',
        allowedRoles: ['Admin', 'WarehouseKeeper'],
        iconName: 'package-plus',
      },
      {
        id: 'suppliers',
        label: 'Nhà cung cấp',
        path: '/app/suppliers',
        pageTitle: 'Danh sách Nhà cung cấp',
        pageSubtitle: 'Quản lý đối tác phụ tùng, thời hạn công nợ & số dư phải trả',
        allowedRoles: ['Admin', 'ServiceAdvisor', 'WarehouseKeeper'],
        iconName: 'truck',
      },
    ],
  },
  {
    id: 'workshop',
    label: 'Xưởng & Kỹ thuật',
    items: [
      {
        id: 'kanban',
        label: 'Bảng Kanban Xưởng',
        path: '/app/workshop/kanban',
        pageTitle: 'Bảng Điều phối Kanban Xưởng',
        pageSubtitle: 'Theo dõi 5 giai đoạn xe trong xưởng & cầu nâng đồng bộ thời gian thực qua SignalR',
        allowedRoles: ['Admin', 'ServiceAdvisor', 'WarehouseKeeper'],
        iconName: 'kanban',
      },
      {
        id: 'bays',
        label: 'Sơ đồ Cầu nâng',
        path: '/app/workshop/bays',
        pageTitle: 'Sơ đồ Cầu nâng Xưởng',
        pageSubtitle: 'Trạng thái trống / đang sửa chữa / bảo trì của toàn bộ khoang cầu nâng',
        allowedRoles: ['Admin', 'ServiceAdvisor', 'WarehouseKeeper'],
        iconName: 'wrench',
      },
      {
        id: 'my-tasks',
        label: 'Công việc của tôi',
        path: '/app/workshop/my-tasks',
        pageTitle: 'Bảng Công việc Kỹ thuật',
        pageSubtitle: 'Danh sách đầu việc thi công & phụ tùng lắp kèm (ẩn 100% giá tiền)',
        allowedRoles: ['Technician', 'Admin'],
        iconName: 'clipboard',
      },
    ],
  },
  {
    id: 'finance',
    label: 'Tài chính & Báo cáo',
    items: [
      {
        id: 'dashboard',
        label: 'Báo cáo Lãi thực',
        path: '/app/reports/dashboard',
        pageTitle: 'Executive Dashboard & Lãi thực (NetProfit)',
        pageSubtitle: 'Doanh thu thuần loại trừ VAT, lãi gộp thực tế, hoa hồng thợ & cảnh báo tồn/nợ',
        allowedRoles: ['Admin'],
        iconName: 'bar-chart',
      },
      {
        id: 'invoices',
        label: 'Hóa đơn & Quyết toán',
        path: '/app/finance/invoices',
        pageTitle: 'Hóa đơn & Quyết toán Split Payment',
        pageSubtitle: 'Thu tiền tách nguồn (Chủ xe + Bảo hiểm), xuất Hóa đơn PDF & quản lý hóa đơn đã hủy',
        allowedRoles: ['Admin', 'ServiceAdvisor'],
        iconName: 'receipt',
      },
      {
        id: 'receivables',
        label: 'Công nợ Phải thu (AR)',
        path: '/app/finance/receivables',
        pageTitle: 'Sổ Công nợ Phải thu (AR)',
        pageSubtitle: 'Theo dõi công nợ Khách hàng / Bảo hiểm, thu nợ & duyệt chế tài bồi thường',
        allowedRoles: ['Admin', 'ServiceAdvisor'],
        iconName: 'arrow-down-left',
      },
      {
        id: 'payables',
        label: 'Công nợ Phải trả (AP)',
        path: '/app/finance/payables',
        pageTitle: 'Sổ Công nợ Phải trả Nhà cung cấp (AP)',
        pageSubtitle: 'Công nợ từ Phiếu nhập kho NCC & Mua ngoài Buy-In, thanh toán & tuổi nợ quá hạn',
        allowedRoles: ['Admin', 'WarehouseKeeper'],
        iconName: 'arrow-up-right',
      },
      {
        id: 'reminders',
        label: 'Nhắc Bảo dưỡng 180d',
        path: '/app/reports/reminders',
        pageTitle: 'Lịch Nhắc Bảo dưỡng Định kỳ (180 ngày)',
        pageSubtitle: 'Danh sách xe đến kỳ nhắc bảo dưỡng từ Hangfire MaintenanceReminderScanJob',
        allowedRoles: ['Admin', 'ServiceAdvisor'],
        iconName: 'bell',
      },
      {
        id: 'audit-logs',
        label: 'Nhật ký Kiểm toán',
        path: '/app/audit-logs',
        pageTitle: 'Nhật ký Kiểm toán Bất biến (Audit Logs)',
        pageSubtitle: 'Tra cứu toàn bộ thao tác nhạy cảm kèm OldValues / NewValues JSON',
        allowedRoles: ['Admin'],
        iconName: 'shield',
      },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItemConfig[] = NAV_GROUPS.flatMap((g) => g.items);

export function getNavItemForPath(pathname: string): NavItemConfig | undefined {
  if (pathname.startsWith('/app/repair-orders/')) {
    return {
      id: 'repair-order-detail',
      label: 'Chi tiết RO',
      path: '/app/repair-orders',
      pageTitle: 'Chi tiết Lệnh Sửa chữa (RO)',
      pageSubtitle: 'Theo dõi trạng thái State Machine, hạng mục DVI, kho phụ tùng & chứng từ PDF',
      allowedRoles: ['Admin', 'ServiceAdvisor', 'WarehouseKeeper', 'Technician'],
      iconName: 'file-text',
    };
  }
  return ALL_NAV_ITEMS.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  );
}

export function isRouteAllowedForRole(pathname: string, role: UserRole): boolean {
  if (pathname.startsWith('/app/repair-orders/')) {
    return ['Admin', 'ServiceAdvisor', 'WarehouseKeeper', 'Technician'].includes(role);
  }
  const navItem = getNavItemForPath(pathname);
  if (!navItem) return false;
  return navItem.allowedRoles.includes(role);
}

// Fine-grained feature capability helpers (SRS Section 2.2)
export function canManageCustomers(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor';
}

export function canEditCreditTerms(role: UserRole): boolean {
  return role === 'Admin';
}

export function canManageVehicles(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor';
}

export function canViewWac(role: UserRole): boolean {
  return role === 'Admin';
}

export function canManageInventoryCatalog(role: UserRole): boolean {
  return role === 'Admin' || role === 'WarehouseKeeper';
}

export function canCreateBay(role: UserRole): boolean {
  return role === 'Admin';
}

export function canEditBay(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor';
}

export function canReadKanbanBays(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor' || role === 'WarehouseKeeper';
}

// Phase 2 Capabilities
export function canManageRepairOrders(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor';
}

export function canApproveDiscountOverride(role: UserRole): boolean {
  return role === 'Admin';
}

export function canViewRoFinancials(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor';
}

export function canViewRoCostsAndProfit(role: UserRole): boolean {
  return role === 'Admin';
}

export function canViewStockLedger(role: UserRole): boolean {
  return role === 'Admin' || role === 'WarehouseKeeper';
}

export function canCreatePurchaseReceipt(role: UserRole): boolean {
  return role === 'Admin' || role === 'WarehouseKeeper';
}

export function canFulfillWarehouseParts(role: UserRole): boolean {
  return role === 'Admin' || role === 'WarehouseKeeper';
}

export function canRequestPartReturn(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor';
}

export function canAdjustPartStock(role: UserRole): boolean {
  return role === 'Admin';
}

// Phase 4 Capabilities
export function canCheckoutRo(role: UserRole): boolean {
  return role === 'Admin' || role === 'ServiceAdvisor';
}

export function canVoidInvoice(role: UserRole): boolean {
  return role === 'Admin';
}

export function canApproveArWriteOff(role: UserRole): boolean {
  return role === 'Admin';
}

export function canManagePayables(role: UserRole): boolean {
  return role === 'Admin' || role === 'WarehouseKeeper';
}
