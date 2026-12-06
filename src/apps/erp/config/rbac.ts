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
    description: 'Toàn quyền điều hành, xem giá vốn WAC, duyệt hạn mức nợ & cấu hình cầu nâng',
  },
  ServiceAdvisor: {
    role: 'ServiceAdvisor',
    titleVi: 'Cố vấn Dịch vụ',
    shortLabelVi: 'Cố vấn DV',
    defaultHomeRoute: '/app/lookup',
    badgeTone: 'sky',
    dotClass: 'bg-sky-500',
    pillActiveClass: 'bg-sky-600 text-white border-sky-600 shadow-xs',
    description: 'Tra cứu xe, quản lý Khách hàng & Hồ sơ xe, điều phối cầu nâng (ẩn giá vốn WAC)',
  },
  WarehouseKeeper: {
    role: 'WarehouseKeeper',
    titleVi: 'Thủ kho Phụ tùng',
    shortLabelVi: 'Thủ kho',
    defaultHomeRoute: '/app/inventory/parts',
    badgeTone: 'emerald',
    dotClass: 'bg-emerald-500',
    pillActiveClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    description: 'Quản lý danh mục phụ tùng, tồn kho, nhà cung cấp & theo dõi cầu nâng',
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

export interface NavItemConfig {
  id: string;
  label: string;
  path: string;
  pageTitle: string;
  pageSubtitle: string;
  allowedRoles: readonly UserRole[];
  iconName: 'search' | 'users' | 'car' | 'package' | 'truck' | 'wrench' | 'clipboard';
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'crm',
    label: 'Tiếp nhận & CRM',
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
        pageSubtitle: 'Tồn thực tế (OnHand), Giữ chỗ (Reserved), Khả dụng & cảnh báo MinStock',
        allowedRoles: ['Admin', 'ServiceAdvisor', 'WarehouseKeeper'],
        iconName: 'package',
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
];

export const ALL_NAV_ITEMS: NavItemConfig[] = NAV_GROUPS.flatMap((g) => g.items);

export function getNavItemForPath(pathname: string): NavItemConfig | undefined {
  return ALL_NAV_ITEMS.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`),
  );
}

export function isRouteAllowedForRole(pathname: string, role: UserRole): boolean {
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
