import { httpClient } from '@/shared/api/httpClient';
import type {
  AccountsPayableDto,
  AccountsReceivableDto,
  AdminInvoiceDto,
  AuditLogDto,
  CheckoutRoRequest,
  DebtPaymentRequest,
  DebtStatus,
  ExecutiveDashboardDto,
  InvoiceDto,
  InvoiceStatus,
  MaintenanceReminderDto,
  PagedResult,
  PayableSettlementResultDto,
  PayableSourceType,
  ReceivableSettlementResultDto,
  ReminderStatus,
  UpdateMaintenanceReminderStatusRequest,
  VoidInvoiceRequest,
  WriteOffReceivableRequest,
  WriteOffReceivableResultDto,
} from '@/shared/types/api';

export async function checkoutRepairOrder(
  roId: string,
  payload: CheckoutRoRequest,
): Promise<InvoiceDto> {
  const { data } = await httpClient.post<InvoiceDto>(
    `/api/v1/finance/ro/${roId}/checkout`,
    payload,
  );
  return data;
}

export interface InvoicesQueryParams {
  status?: InvoiceStatus | '';
  customerId?: string;
  repairOrderId?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function getInvoices(
  params: InvoicesQueryParams = {},
): Promise<PagedResult<InvoiceDto>> {
  const { data } = await httpClient.get<PagedResult<InvoiceDto>>('/api/v1/finance/invoices', {
    params: {
      status: params.status || undefined,
      customerId: params.customerId || undefined,
      repairOrderId: params.repairOrderId || undefined,
      fromDate: params.fromDate || undefined,
      toDate: params.toDate || undefined,
      search: params.search?.trim() || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 15,
    },
  });
  return data;
}

export async function getInvoiceById(id: string): Promise<InvoiceDto> {
  const { data } = await httpClient.get<InvoiceDto>(`/api/v1/finance/invoices/${id}`);
  return data;
}

export async function voidInvoice(
  id: string,
  payload: VoidInvoiceRequest,
): Promise<AdminInvoiceDto> {
  const { data } = await httpClient.post<AdminInvoiceDto>(
    `/api/v1/finance/invoices/${id}/void`,
    payload,
  );
  return data;
}

export interface ReceivablesQueryParams {
  customerId?: string;
  status?: DebtStatus | '';
  overdueOnly?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function getReceivables(
  params: ReceivablesQueryParams = {},
): Promise<PagedResult<AccountsReceivableDto>> {
  const { data } = await httpClient.get<PagedResult<AccountsReceivableDto>>(
    '/api/v1/finance/receivables',
    {
      params: {
        customerId: params.customerId || undefined,
        status: params.status || undefined,
        overdueOnly: params.overdueOnly ? true : undefined,
        search: params.search?.trim() || undefined,
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 15,
      },
    },
  );
  return data;
}

export async function collectReceivable(
  id: string,
  payload: DebtPaymentRequest,
): Promise<ReceivableSettlementResultDto> {
  const { data } = await httpClient.post<ReceivableSettlementResultDto>(
    `/api/v1/finance/receivables/${id}/collect`,
    payload,
  );
  return data;
}

export async function writeOffReceivable(
  id: string,
  payload: WriteOffReceivableRequest,
): Promise<WriteOffReceivableResultDto> {
  const { data } = await httpClient.post<WriteOffReceivableResultDto>(
    `/api/v1/finance/receivables/${id}/write-off`,
    payload,
  );
  return data;
}

export interface PayablesQueryParams {
  supplierId?: string;
  sourceType?: PayableSourceType | '';
  status?: DebtStatus | '';
  overdueOnly?: boolean;
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function getPayables(
  params: PayablesQueryParams = {},
): Promise<PagedResult<AccountsPayableDto>> {
  const { data } = await httpClient.get<PagedResult<AccountsPayableDto>>(
    '/api/v1/finance/payables',
    {
      params: {
        supplierId: params.supplierId || undefined,
        sourceType: params.sourceType || undefined,
        status: params.status || undefined,
        overdueOnly: params.overdueOnly ? true : undefined,
        search: params.search?.trim() || undefined,
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 15,
      },
    },
  );
  return data;
}

export async function payPayable(
  id: string,
  payload: DebtPaymentRequest,
): Promise<PayableSettlementResultDto> {
  const { data } = await httpClient.post<PayableSettlementResultDto>(
    `/api/v1/finance/payables/${id}/pay`,
    payload,
  );
  return data;
}

export interface DashboardQueryParams {
  fromDate?: string;
  toDate?: string;
  groupBy?: 'day' | 'month';
}

export async function getExecutiveDashboard(
  params: DashboardQueryParams = {},
): Promise<ExecutiveDashboardDto> {
  const { data } = await httpClient.get<ExecutiveDashboardDto>('/api/v1/reports/dashboard', {
    params: {
      fromDate: params.fromDate || undefined,
      toDate: params.toDate || undefined,
      groupBy: params.groupBy || 'day',
    },
  });
  return data;
}

export interface MaintenanceRemindersQueryParams {
  status?: ReminderStatus | '';
  vehicleId?: string;
  customerId?: string;
  page?: number;
  pageSize?: number;
}

export async function getMaintenanceReminders(
  params: MaintenanceRemindersQueryParams = {},
): Promise<PagedResult<MaintenanceReminderDto>> {
  const { data } = await httpClient.get<PagedResult<MaintenanceReminderDto>>(
    '/api/v1/reports/maintenance-reminders',
    {
      params: {
        status: params.status || undefined,
        vehicleId: params.vehicleId || undefined,
        customerId: params.customerId || undefined,
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 15,
      },
    },
  );
  return data;
}

export async function updateMaintenanceReminderStatus(
  id: string,
  payload: UpdateMaintenanceReminderStatusRequest,
): Promise<MaintenanceReminderDto> {
  const { data } = await httpClient.patch<MaintenanceReminderDto>(
    `/api/v1/reports/maintenance-reminders/${id}/status`,
    payload,
  );
  return data;
}

export interface AuditLogsQueryParams {
  userId?: string;
  action?: string;
  entityName?: string;
  entityId?: string;
  fromDate?: string;
  toDate?: string;
  page?: number;
  pageSize?: number;
}

export async function getAuditLogs(
  params: AuditLogsQueryParams = {},
): Promise<PagedResult<AuditLogDto>> {
  const { data } = await httpClient.get<PagedResult<AuditLogDto>>('/api/v1/audit-logs', {
    params: {
      userId: params.userId?.trim() || undefined,
      action: params.action?.trim() || undefined,
      entityName: params.entityName?.trim() || undefined,
      entityId: params.entityId?.trim() || undefined,
      fromDate: params.fromDate || undefined,
      toDate: params.toDate || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    },
  });
  return data;
}
