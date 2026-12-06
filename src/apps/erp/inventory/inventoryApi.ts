import { httpClient } from '@/shared/api/httpClient';
import type {
  AdjustPartStockRequest,
  AdminPartDto,
  ConfirmPartReturnRequest,
  ConfirmPartReturnResultDto,
  CreatePartCommand,
  CreatePurchaseReceiptCommand,
  CreateSupplierCommand,
  IssuePartsForRoRequest,
  IssuePartsResultDto,
  PagedResult,
  PartCatalogItemDto,
  PurchaseReceiptDto,
  ReceiveBuyInPartRequest,
  ReceiveBuyInResultDto,
  RequestPartReturnRequest,
  RequestPartReturnResultDto,
  StockLedgerDto,
  StockMovementType,
  SupplierDto,
  UpdatePartRequest,
  UpdateSupplierRequest,
} from '@/shared/types/api';

export interface PartsQueryParams {
  search?: string;
  category?: string;
  lowStockOnly?: boolean;
  isActive?: boolean | '';
  page?: number;
  pageSize?: number;
}

export async function getParts(
  params: PartsQueryParams,
): Promise<PagedResult<PartCatalogItemDto>> {
  const { data } = await httpClient.get<PagedResult<PartCatalogItemDto>>('/api/v1/inventory/parts', {
    params: {
      search: params.search?.trim() || undefined,
      category: params.category || undefined,
      lowStockOnly: params.lowStockOnly ? true : undefined,
      isActive: params.isActive === '' || params.isActive === undefined ? undefined : params.isActive,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 12,
    },
  });
  return data;
}

export async function createPart(payload: CreatePartCommand): Promise<PartCatalogItemDto> {
  const { data } = await httpClient.post<PartCatalogItemDto>('/api/v1/inventory/parts', payload);
  return data;
}

export async function updatePart(
  id: string,
  payload: UpdatePartRequest,
): Promise<PartCatalogItemDto> {
  const { data } = await httpClient.put<PartCatalogItemDto>(
    `/api/v1/inventory/parts/${id}`,
    payload,
  );
  return data;
}

export interface PartLedgerQueryParams {
  partId: string;
  movementType?: StockMovementType | '';
  page?: number;
  pageSize?: number;
}

export async function getPartLedger(
  params: PartLedgerQueryParams,
): Promise<PagedResult<StockLedgerDto>> {
  const { data } = await httpClient.get<PagedResult<StockLedgerDto>>(
    `/api/v1/inventory/parts/${params.partId}/ledger`,
    {
      params: {
        movementType: params.movementType || undefined,
        page: params.page ?? 1,
        pageSize: params.pageSize ?? 12,
      },
    },
  );
  return data;
}

export async function adjustPartStock(
  partId: string,
  payload: AdjustPartStockRequest,
): Promise<AdminPartDto> {
  const { data } = await httpClient.post<AdminPartDto>(
    `/api/v1/inventory/parts/${partId}/adjust`,
    payload,
  );
  return data;
}

export async function createPurchaseReceipt(
  payload: CreatePurchaseReceiptCommand,
): Promise<PurchaseReceiptDto> {
  const { data } = await httpClient.post<PurchaseReceiptDto>(
    '/api/v1/inventory/purchase-receipts',
    payload,
  );
  return data;
}

export async function issuePartsForRo(
  roId: string,
  payload: IssuePartsForRoRequest,
): Promise<IssuePartsResultDto> {
  const { data } = await httpClient.post<IssuePartsResultDto>(
    `/api/v1/inventory/ro/${roId}/issue-parts`,
    payload,
  );
  return data;
}

export async function receiveBuyInPart(
  roId: string,
  lineItemId: string,
  payload: ReceiveBuyInPartRequest,
): Promise<ReceiveBuyInResultDto> {
  const { data } = await httpClient.post<ReceiveBuyInResultDto>(
    `/api/v1/inventory/ro/${roId}/receive-buy-in/${lineItemId}`,
    payload,
  );
  return data;
}

export async function requestPartReturn(
  roId: string,
  lineItemId: string,
  payload: RequestPartReturnRequest,
): Promise<RequestPartReturnResultDto> {
  const { data } = await httpClient.post<RequestPartReturnResultDto>(
    `/api/v1/inventory/ro/${roId}/request-return/${lineItemId}`,
    payload,
  );
  return data;
}

export async function confirmPartReturn(
  roId: string,
  lineItemId: string,
  payload: ConfirmPartReturnRequest,
): Promise<ConfirmPartReturnResultDto> {
  const { data } = await httpClient.post<ConfirmPartReturnResultDto>(
    `/api/v1/inventory/ro/${roId}/confirm-return/${lineItemId}`,
    payload,
  );
  return data;
}

export interface SuppliersQueryParams {
  search?: string;
  isActive?: boolean | '';
  page?: number;
  pageSize?: number;
}

export async function getSuppliers(
  params: SuppliersQueryParams,
): Promise<PagedResult<SupplierDto>> {
  const { data } = await httpClient.get<PagedResult<SupplierDto>>('/api/v1/suppliers', {
    params: {
      search: params.search?.trim() || undefined,
      isActive: params.isActive === '' || params.isActive === undefined ? undefined : params.isActive,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 12,
    },
  });
  return data;
}

export async function createSupplier(payload: CreateSupplierCommand): Promise<SupplierDto> {
  const { data } = await httpClient.post<SupplierDto>('/api/v1/suppliers', payload);
  return data;
}

export async function updateSupplier(
  id: string,
  payload: UpdateSupplierRequest,
): Promise<SupplierDto> {
  const { data } = await httpClient.put<SupplierDto>(`/api/v1/suppliers/${id}`, payload);
  return data;
}
