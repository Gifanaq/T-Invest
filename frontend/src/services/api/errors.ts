import axios from 'axios';

export interface ValidationIssue {
  loc: (string | number)[];
  msg: string;
  type: string;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number | null,
    message: string,
    public readonly issues: ValidationIssue[] = [],
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function isValidationIssue(value: unknown): value is ValidationIssue {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'loc' in value &&
    Array.isArray(value.loc) &&
    value.loc.every((part) => typeof part === 'string' || typeof part === 'number') &&
    'msg' in value &&
    typeof value.msg === 'string' &&
    'type' in value &&
    typeof value.type === 'string'
  );
}

export function normalizeApiError(error: unknown): unknown {
  if (axios.isCancel(error) || !axios.isAxiosError<{ detail?: unknown }>(error)) {
    return error;
  }

  const status = error.response?.status ?? null;
  const detail = error.response?.data?.detail;
  const issues = Array.isArray(detail) ? detail.filter(isValidationIssue) : [];
  const fallback =
    status === null ? 'Не удалось получить ответ от сервера' : `Ошибка запроса (${status})`;
  const message =
    typeof detail === 'string'
      ? detail
      : issues.length > 0
        ? issues.map((issue) => issue.msg).join(', ')
        : fallback;
  return new ApiError(status, message, issues, error.code);
}
