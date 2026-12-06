import axios from 'axios';

export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errorCode?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

const ERROR_CODE_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Dữ liệu nhập chưa hợp lệ. Vui lòng kiểm tra lại các trường đánh dấu đỏ.',
  UNAUTHORIZED: 'Phiên đăng nhập hết hạn hoặc thông tin xác thực không đúng.',
  FORBIDDEN: 'Tài khoản hiện tại không có quyền thực hiện thao tác này.',
  RESOURCE_NOT_FOUND: 'Không tìm thấy dữ liệu yêu cầu trong hệ thống.',
  DVI_TOKEN_INVALID: 'Liên kết báo giá không hợp lệ hoặc không tồn tại.',
  CONCURRENCY_CONFLICT: 'Dữ liệu vừa được người khác cập nhật. Vui lòng tải lại và thử lại.',
  DUPLICATE_LICENSE_PLATE: 'Biển số xe này đã tồn tại trong hệ thống.',
  BAY_ALREADY_OCCUPIED: 'Cầu nâng hiện đang có xe sử dụng.',
  RO_INVALID_STATE_TRANSITION: 'Không thể chuyển trạng thái Lệnh sửa chữa trái quy trình.',
  RO_CANNOT_CANCEL_AFTER_WORK_STARTED: 'Không thể hủy Lệnh sửa chữa khi thợ đã bắt đầu thi công.',
  ADVISOR_DISCOUNT_LIMIT_EXCEEDED: 'Chiết khấu vượt quá trần 5% của Cố vấn Dịch vụ. Cần Admin phê duyệt.',
  CREDIT_LIMIT_EXCEEDED: 'Vượt quá hạn mức công nợ cho phép của khách hàng.',
  MANDATORY_ITEM_CANNOT_DECLINE: 'Không thể từ chối hạng mục an toàn bắt buộc.',
  DVI_QUOTE_EXPIRED: 'Báo giá đã hết hạn hiệu lực 7 ngày.',
  INSUFFICIENT_STOCK_TO_ISSUE: 'Tồn kho thực tế không đủ để xuất cho lệnh sửa chữa.',
};

const FIELD_LABEL_VI: Record<string, string> = {
  username: 'Tên đăng nhập',
  password: 'Mật khẩu',
  fullname: 'Họ và tên',
  phone: 'Số điện thoại',
  email: 'Email',
  address: 'Địa chỉ',
  taxcode: 'Mã số thuế',
  creditlimit: 'Hạn mức công nợ',
  paymenttermdays: 'Số ngày nợ',
  customerid: 'Chủ sở hữu',
  displayplate: 'Biển số xe',
  brand: 'Hãng xe',
  model: 'Dòng xe',
  latestodo: 'Số km (ODO)',
  vin: 'Số khung (VIN)',
  modelyear: 'Năm sản xuất',
  sku: 'Mã SKU',
  name: 'Tên hiển thị',
  category: 'Danh mục',
  unit: 'Đơn vị tính',
  defaultsellprice: 'Giá bán niêm yết',
  defaultvatrate: 'Thuế VAT',
  minstock: 'Tồn tối thiểu',
  code: 'Mã định danh',
  baytype: 'Loại cầu nâng',
};

function translateValidationText(raw: string): string {
  const requiredMatch = /^The\s+([A-Za-z0-9_]+)\s+field is required\.?$/i.exec(raw.trim());
  if (requiredMatch) {
    const label = FIELD_LABEL_VI[requiredMatch[1].toLowerCase()] ?? requiredMatch[1];
    return `${label} là bắt buộc.`;
  }
  const notEmptyMatch = /^'([A-Za-z0-9_]+)'\s+must not be empty\.?$/i.exec(raw.trim());
  if (notEmptyMatch) {
    const label = FIELD_LABEL_VI[notEmptyMatch[1].toLowerCase()] ?? notEmptyMatch[1];
    return `${label} không được để trống.`;
  }
  return raw;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode?: string;
  readonly detail?: string;
  readonly title?: string;
  readonly fieldErrors: Record<string, string[]>;
  readonly traceId?: string;
  readonly userMessage: string;

  constructor(params: {
    status: number;
    errorCode?: string;
    detail?: string;
    title?: string;
    fieldErrors?: Record<string, string[]>;
    traceId?: string;
    userMessage: string;
  }) {
    super(params.userMessage);
    this.name = 'ApiError';
    this.status = params.status;
    this.errorCode = params.errorCode;
    this.detail = params.detail;
    this.title = params.title;
    this.fieldErrors = params.fieldErrors ?? {};
    this.traceId = params.traceId;
    this.userMessage = params.userMessage;
  }
}

function normalizeFieldErrors(rawErrors?: Record<string, string[]>): Record<string, string[]> {
  if (!rawErrors) return {};
  const result: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(rawErrors)) {
    const camelKey = key.length > 0 ? key.charAt(0).toLowerCase() + key.slice(1) : key;
    result[camelKey] = (messages ?? []).map(translateValidationText);
  }
  return result;
}

export function parseApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const data = error.response?.data as ProblemDetails | string | undefined;

    if (status === 0) {
      return new ApiError({
        status: 0,
        errorCode: 'NETWORK_ERROR',
        userMessage:
          'Không thể kết nối tới máy chủ GarageFlow API. Vui lòng kiểm tra Docker Backend tại cổng 5000.',
      });
    }

    if (data && typeof data === 'object') {
      const fieldErrors = normalizeFieldErrors(data.errors);
      const firstFieldMsg = Object.values(fieldErrors).flat()[0];

      let userMessage = '';
      if (data.detail && data.detail.trim().length > 0 && data.errorCode !== 'VALIDATION_ERROR') {
        userMessage = data.detail;
      } else if (firstFieldMsg) {
        userMessage = firstFieldMsg;
      } else if (data.detail && data.detail.trim().length > 0) {
        userMessage = data.detail;
      } else if (data.errorCode && ERROR_CODE_MESSAGES[data.errorCode]) {
        userMessage = ERROR_CODE_MESSAGES[data.errorCode];
      } else if (data.title && !data.title.toLowerCase().includes('one or more validation')) {
        userMessage = data.title;
      } else if (status === 401) {
        userMessage = ERROR_CODE_MESSAGES.UNAUTHORIZED;
      } else if (status === 403) {
        userMessage = ERROR_CODE_MESSAGES.FORBIDDEN;
      } else if (status === 404) {
        userMessage = ERROR_CODE_MESSAGES.RESOURCE_NOT_FOUND;
      } else if (status === 409) {
        userMessage = ERROR_CODE_MESSAGES.CONCURRENCY_CONFLICT;
      } else {
        userMessage = `Yêu cầu thất bại (Mã lỗi HTTP ${status}).`;
      }

      return new ApiError({
        status,
        errorCode: data.errorCode,
        detail: data.detail,
        title: data.title,
        fieldErrors,
        traceId: data.traceId,
        userMessage,
      });
    }

    return new ApiError({
      status,
      userMessage:
        status === 403
          ? ERROR_CODE_MESSAGES.FORBIDDEN
          : status === 401
            ? ERROR_CODE_MESSAGES.UNAUTHORIZED
            : `Máy chủ phản hồi lỗi HTTP ${status}.`,
    });
  }

  if (error instanceof Error) {
    return new ApiError({
      status: 0,
      userMessage: error.message || 'Đã xảy ra lỗi không xác định.',
    });
  }

  return new ApiError({
    status: 0,
    userMessage: 'Đã xảy ra lỗi không xác định.',
  });
}

export function getErrorMessage(error: unknown): string {
  return parseApiError(error).userMessage;
}

export function getFieldErrors(error: unknown): Record<string, string[]> {
  return parseApiError(error).fieldErrors;
}
