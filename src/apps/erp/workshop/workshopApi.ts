import { httpClient } from '@/shared/api/httpClient';
import type {
  CreateServiceBayCommand,
  KanbanBayDto,
  ServiceBayDto,
  TechnicianMyTaskItemDto,
  TechnicianTaskActionResultDto,
  UpdateServiceBayRequest,
  WorkshopKanbanDto,
} from '@/shared/types/api';

export async function getServiceBays(): Promise<ServiceBayDto[]> {
  const { data } = await httpClient.get<ServiceBayDto[]>('/api/v1/workshop/bays');
  return data;
}

export async function getWorkshopKanban(): Promise<WorkshopKanbanDto> {
  const { data } = await httpClient.get<WorkshopKanbanDto>('/api/v1/workshop/kanban');
  return data;
}

export async function getWorkshopKanbanBays(): Promise<KanbanBayDto[]> {
  const data = await getWorkshopKanban();
  return data.serviceBays ?? [];
}

export async function createServiceBay(
  payload: CreateServiceBayCommand,
): Promise<ServiceBayDto> {
  const { data } = await httpClient.post<ServiceBayDto>('/api/v1/workshop/bays', payload);
  return data;
}

export async function updateServiceBay(
  id: string,
  payload: UpdateServiceBayRequest,
): Promise<ServiceBayDto> {
  const { data } = await httpClient.put<ServiceBayDto>(`/api/v1/workshop/bays/${id}`, payload);
  return data;
}

export async function getMyTasks(): Promise<TechnicianMyTaskItemDto[]> {
  const { data } = await httpClient.get<TechnicianMyTaskItemDto[]>('/api/v1/workshop/my-tasks');
  return data;
}

export async function startTechnicianTask(
  lineItemId: string,
): Promise<TechnicianTaskActionResultDto> {
  const { data } = await httpClient.post<TechnicianTaskActionResultDto>(
    `/api/v1/workshop/tasks/${lineItemId}/start`,
  );
  return data;
}

export async function completeTechnicianTask(
  lineItemId: string,
): Promise<TechnicianTaskActionResultDto> {
  const { data } = await httpClient.post<TechnicianTaskActionResultDto>(
    `/api/v1/workshop/tasks/${lineItemId}/complete`,
  );
  return data;
}
