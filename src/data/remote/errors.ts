/** 서버 오류 형식 `{ error: { code, message, details } }`를 그대로 옮긴 오류 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** 서버에 없는 기능 */
export const NOT_SUPPORTED = 'NOT_SUPPORTED';
/** 인터넷이 안 되거나 서버가 응답하지 않음 */
export const NETWORK_ERROR = 'NETWORK_ERROR';

export function isApiError(e: unknown, ...codes: string[]): e is ApiError {
  return e instanceof ApiError && (codes.length === 0 || codes.includes(e.code));
}

export function notSupported(what: string): ApiError {
  return new ApiError(0, NOT_SUPPORTED, `${what}은(는) 아직 서버에서 지원하지 않아요`);
}

/** 응답 본문에서 서버 오류를 꺼냄. 형식이 다르면 상태 코드로 대신함 */
export function parseApiError(status: number, body: unknown): ApiError {
  const err = (body as { error?: { code?: unknown; message?: unknown; details?: unknown } } | null)
    ?.error;
  const code = typeof err?.code === 'string' ? err.code : `HTTP_${status}`;
  const message = typeof err?.message === 'string' ? err.message : `요청에 실패했어요 (${status})`;
  const details =
    err?.details && typeof err.details === 'object' ? (err.details as Record<string, unknown>) : {};
  return new ApiError(status, code, message, details);
}
