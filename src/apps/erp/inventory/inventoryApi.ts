import { httpClient } from '@/shared/api/httpClient';
import type {
  CreatePartCommand,
  CreateSupplierCommand,
  PagedResult,
  PartCatalogItemDto,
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
