import { httpClient } from '@/shared/api/httpClient';
import { ApiError, parseApiError } from '@/shared/api/problemDetails';
import type {
  ApproveByAdvisorRequest,
  ApproveDiscountOverrideRequest,
  AssignBayAndStartRequest,
  CancelRepairOrderRequest,
  ConfirmRoMediaUploadRequest,
  ConfirmedRoMediaDto,
  CreateRepairOrderCommand,
  CreateSupplementalQuoteRequest,
  KanbanStage,
  PagedResult,
  PresignRoMediaUploadRequest,
  PresignRoMediaUploadResponseDto,
  QcReviewRequest,
  RepairOrderStatus,
  RoDetailDto,
  RoListItemDto,
  SaveQuoteDraftRequest,
  SendQuoteResponseDto,
} from '@/shared/types/api';

export interface RepairOrdersQueryParams {
  status?: RepairOrderStatus | '';
  kanbanStage?: KanbanStage | '';
  plate?: string;
  customerId?: string;
  page?: number;
  pageSize?: number;
}

export async function getRepairOrders(
  params: RepairOrdersQueryParams,
): Promise<PagedResult<RoListItemDto>> {
  const { data } = await httpClient.get<PagedResult<RoListItemDto>>('/api/v1/repair-orders', {
    params: {
      status: params.status || undefined,
      kanbanStage: params.kanbanStage || undefined,
      plate: params.plate?.trim() || undefined,
      customerId: params.customerId || undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 12,
    },
  });
  return data;
}

export async function getRepairOrderById(id: string): Promise<RoDetailDto> {
  const { data } = await httpClient.get<RoDetailDto>(`/api/v1/repair-orders/${id}`);
  return data;
}

export async function createRepairOrder(payload: CreateRepairOrderCommand): Promise<RoDetailDto> {
  const { data } = await httpClient.post<RoDetailDto>('/api/v1/repair-orders', payload);
  return data;
}

export async function presignRoMediaUpload(
  roId: string,
  payload: PresignRoMediaUploadRequest,
): Promise<PresignRoMediaUploadResponseDto> {
  const { data } = await httpClient.post<PresignRoMediaUploadResponseDto>(
    `/api/v1/repair-orders/${roId}/media/presign-upload`,
    payload,
  );
  return data;
}

export async function uploadFileToPresignedUrl(uploadUrl: string, file: File): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  });
  if (!res.ok) {
    throw new Error(`Upload ảnh lên MinIO thất bại (HTTP ${res.status}).`);
  }
}

export async function confirmRoMediaUpload(
  roId: string,
  payload: ConfirmRoMediaUploadRequest,
): Promise<ConfirmedRoMediaDto> {
  const { data } = await httpClient.post<ConfirmedRoMediaDto>(
    `/api/v1/repair-orders/${roId}/media/confirm`,
    payload,
  );
  return data;
}

export async function saveQuoteDraft(
  roId: string,
  payload: SaveQuoteDraftRequest,
): Promise<RoDetailDto> {
  const { data } = await httpClient.put<RoDetailDto>(
    `/api/v1/repair-orders/${roId}/quote-draft`,
    payload,
  );
  return data;
}

export async function approveDiscountOverride(
  roId: string,
  payload: ApproveDiscountOverrideRequest,
): Promise<RoDetailDto> {
  const { data } = await httpClient.post<RoDetailDto>(
    `/api/v1/repair-orders/${roId}/approve-discount-override`,
    payload,
  );
  return data;
}

export async function sendQuote(roId: string): Promise<SendQuoteResponseDto> {
  const { data } = await httpClient.post<SendQuoteResponseDto>(
    `/api/v1/repair-orders/${roId}/send-quote`,
  );
  return data;
}

export async function createSupplementalQuote(
  roId: string,
  payload: CreateSupplementalQuoteRequest,
): Promise<SendQuoteResponseDto> {
  const { data } = await httpClient.post<SendQuoteResponseDto>(
    `/api/v1/repair-orders/${roId}/supplemental-quotes`,
    payload,
  );
  return data;
}

export async function approveByAdvisor(
  roId: string,
  payload: ApproveByAdvisorRequest,
): Promise<RoDetailDto> {
  const { data } = await httpClient.post<RoDetailDto>(
    `/api/v1/repair-orders/${roId}/approve-by-advisor`,
    payload,
  );
  return data;
}

export async function assignBayAndStart(
  roId: string,
  payload: AssignBayAndStartRequest,
): Promise<RoDetailDto> {
  const { data } = await httpClient.post<RoDetailDto>(
    `/api/v1/repair-orders/${roId}/assign-bay-and-start`,
    payload,
  );
  return data;
}

export async function submitQc(roId: string): Promise<RoDetailDto> {
  const { data } = await httpClient.post<RoDetailDto>(`/api/v1/repair-orders/${roId}/submit-qc`);
  return data;
}

export async function qcReview(roId: string, payload: QcReviewRequest): Promise<RoDetailDto> {
  const { data } = await httpClient.post<RoDetailDto>(
    `/api/v1/repair-orders/${roId}/qc-review`,
    payload,
  );
  return data;
}

export async function cancelRepairOrder(
  roId: string,
  payload: CancelRepairOrderRequest,
): Promise<RoDetailDto> {
  const { data } = await httpClient.post<RoDetailDto>(
    `/api/v1/repair-orders/${roId}/cancel`,
    payload,
  );
  return data;
}

export type RoPdfType = 'quote' | 'job-card' | 'invoice';

export async function downloadRoPdf(
  roId: string,
  roNumber: string,
  type: RoPdfType,
): Promise<void> {
  try {
    const response = await httpClient.get<Blob>(`/api/v1/repair-orders/${roId}/pdf/${type}`, {
      responseType: 'blob',
    });

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);

    // Open in new tab or trigger download cleanly
    const a = document.createElement('a');
    a.href = url;
    a.download = `${roNumber}-${type}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) {
    // When responseType is 'blob', ProblemDetails error body arrives as a Blob
    if (err instanceof ApiError) {
      throw err;
    }
    const maybeErr = err as { response?: { data?: Blob; status?: number } };
    if (maybeErr?.response?.data instanceof Blob) {
      try {
        const text = await maybeErr.response.data.text();
        const json = JSON.parse(text) as { detail?: string; errorCode?: string; title?: string };
        throw new ApiError({
          status: maybeErr.response.status ?? 400,
          errorCode: json.errorCode,
          detail: json.detail,
          title: json.title,
          userMessage: json.detail || json.title || 'Không thể xuất file PDF cho lệnh sửa chữa này.',
        });
      } catch (inner) {
        if (inner instanceof ApiError) throw inner;
      }
    }
    throw parseApiError(err);
  }
}
