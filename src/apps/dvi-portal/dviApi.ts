import type {
  DviApproveRequest,
  DviApproveResponseDto,
  DviDeclineRequest,
  DviDeclineResponseDto,
  DviQuoteViewDto,
} from '@/shared/types/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(
  /\/+$/,
  '',
);

interface ProblemDetailsBody {
  title?: string;
  detail?: string;
  status?: number;
  errorCode?: string;
  errors?: Record<string, string[]>;
}

export class DviApiError extends Error {
  status: number;
  errorCode?: string;
  validationErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    errorCode?: string,
    validationErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'DviApiError';
    this.status = status;
    this.errorCode = errorCode;
    this.validationErrors = validationErrors;
  }
}

const ERROR_CODE_MAP: Record<string, string> = {
  DVI_TOKEN_INVALID: 'Đường dẫn báo giá không tồn tại hoặc đã bị thu hồi.',
  DVI_QUOTE_EXPIRED: 'Báo giá đã hết hiệu lực 7 ngày. Vui lòng liên hệ Cố vấn Dịch vụ.',
  MANDATORY_ITEM_CANNOT_DECLINE: 'Không thể bỏ chọn hạng mục an toàn bắt buộc.',
  CONCURRENCY_CONFLICT: 'Dữ liệu vừa được cập nhật đồng thời. Vui lòng tải lại trang.',
};

async function parseDviError(res: Response): Promise<DviApiError> {
  try {
    const body = (await res.json()) as ProblemDetailsBody;
    const validationFirst = body.errors
      ? Object.values(body.errors).flat().find(Boolean)
      : undefined;
    const mapped = body.errorCode ? ERROR_CODE_MAP[body.errorCode] : undefined;
    const message =
      validationFirst ||
      body.detail ||
      mapped ||
      body.title ||
      `Yêu cầu thất bại (HTTP ${res.status}).`;
    return new DviApiError(message, res.status, body.errorCode, body.errors);
  } catch {
    return new DviApiError(
      res.status === 404
        ? ERROR_CODE_MAP.DVI_TOKEN_INVALID
        : `Không thể kết nối máy chủ (HTTP ${res.status}).`,
      res.status,
    );
  }
}

async function dviRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json, application/problem+json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    throw new DviApiError(
      'Mất kết nối mạng tới máy chủ Gara. Vui lòng kiểm tra 4G/Wi-Fi và thử lại.',
      0,
    );
  }

  if (!response.ok) {
    throw await parseDviError(response);
  }

  return (await response.json()) as T;
}

export function fetchDviQuote(token: string): Promise<DviQuoteViewDto> {
  return dviRequest<DviQuoteViewDto>(`/api/v1/dvi-portal/${encodeURIComponent(token)}`, {
    method: 'GET',
  });
}

export function approveDviQuote(
  token: string,
  payload: DviApproveRequest,
  idempotencyKey: string,
): Promise<DviApproveResponseDto> {
  return dviRequest<DviApproveResponseDto>(
    `/api/v1/dvi-portal/${encodeURIComponent(token)}/approve`,
    {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    },
  );
}

export function declineDviQuote(
  token: string,
  payload: DviDeclineRequest,
  idempotencyKey: string,
): Promise<DviDeclineResponseDto> {
  return dviRequest<DviDeclineResponseDto>(
    `/api/v1/dvi-portal/${encodeURIComponent(token)}/decline-all`,
    {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    },
  );
}
