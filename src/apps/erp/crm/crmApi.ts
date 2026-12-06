import { httpClient } from '@/shared/api/httpClient';
import type {
  CreateCustomerCommand,
  CreateVehicleCommand,
  CustomerDetailDto,
  CustomerDto,
  CustomerType,
  PagedResult,
  UpdateCustomerRequest,
  UpdateVehicleRequest,
  VehicleDto,
  VehicleLookupDto,
} from '@/shared/types/api';

export interface CustomersQueryParams {
  type?: CustomerType | '';
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function getCustomers(
  params: CustomersQueryParams,
): Promise<PagedResult<CustomerDto>> {
  const { data } = await httpClient.get<PagedResult<CustomerDto>>('/api/v1/customers', {
    params: {
      type: params.type || undefined,
      search: params.search?.trim() || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 12,
    },
  });
  return data;
}

export async function getCustomerById(id: string): Promise<CustomerDetailDto> {
  const { data } = await httpClient.get<CustomerDetailDto>(`/api/v1/customers/${id}`);
  return data;
}

export async function createCustomer(payload: CreateCustomerCommand): Promise<CustomerDto> {
  const { data } = await httpClient.post<CustomerDto>('/api/v1/customers', payload);
  return data;
}

export async function updateCustomer(
  id: string,
  payload: UpdateCustomerRequest,
): Promise<CustomerDto> {
  const { data } = await httpClient.put<CustomerDto>(`/api/v1/customers/${id}`, payload);
  return data;
}

export interface VehiclesQueryParams {
  customerId?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export async function getVehicles(params: VehiclesQueryParams): Promise<PagedResult<VehicleDto>> {
  const { data } = await httpClient.get<PagedResult<VehicleDto>>('/api/v1/vehicles', {
    params: {
      customerId: params.customerId || undefined,
      search: params.search?.trim() || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 12,
    },
  });
  return data;
}

export async function lookupVehicleByPlate(plate: string): Promise<VehicleLookupDto> {
  const { data } = await httpClient.get<VehicleLookupDto>('/api/v1/vehicles/lookup', {
    params: { plate: plate.trim() },
  });
  return data;
}

export async function createVehicle(payload: CreateVehicleCommand): Promise<VehicleDto> {
  const { data } = await httpClient.post<VehicleDto>('/api/v1/vehicles', payload);
  return data;
}

export async function updateVehicle(
  id: string,
  payload: UpdateVehicleRequest,
): Promise<VehicleDto> {
  const { data } = await httpClient.put<VehicleDto>(`/api/v1/vehicles/${id}`, payload);
  return data;
}
