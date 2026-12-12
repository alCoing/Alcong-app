import { API_BASE, REQUEST_TIMEOUT_MS } from './config';
import { ApiError, NETWORK_ERROR, parseApiError } from './errors';
import { clearTokens, loadTokens, saveTokens, type Tokens } from './tokens';

export type Query = Record<string, string | number | undefined | null>;

export interface RequestOptions {
  body?: unknown;
  query?: Query;
  /** false면 로그인 토큰 없이 보냄 (로그인, 토큰 갱신) */
  auth?: boolean;
}

interface TokenPairResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
}

/** access token이 이 시간 안에 끝나면 미리 갱신 */
const REFRESH_MARGIN_MS = 30_000;

const expiredListeners = new Set<() => void>();

/** 로그인이 풀렸을 때(갱신 실패) 알림. 앱은 세션을 다시 확인해 로그인 화면으로 보냄 */
export function onSessionExpired(cb: () => void): () => void {
  expiredListeners.add(cb);
  return () => expiredListeners.delete(cb);
}

export function toTokens(res: TokenPairResponse): Tokens {
  return {
    accessToken: res.accessToken,
    refreshToken: res.refreshToken,
    expiresAt: Date.parse(res.accessTokenExpiresAt),
  };
}

function buildUrl(path: string, query?: Query): string {
  const params = Object.entries(query ?? {}).filter(([, v]) => v !== undefined && v !== null);
  if (params.length === 0) return `${API_BASE}${path}`;
  const qs = params.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
  return `${API_BASE}${path}?${qs.join('&')}`;
}

async function send(
  method: string,
  path: string,
  { body, query }: RequestOptions,
  accessToken: string | null,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(buildUrl(path, query), {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR, '서버에 연결할 수 없어요');
  } finally {
    clearTimeout(timer);
  }
}

async function readBody(res: Response): Promise<unknown> {
  if (res.status === 204) return undefined;
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// 갱신 요청은 동시에 하나만 보냄 (refresh token은 한 번 쓰면 바뀌고, 재사용하면 모든 로그인이 끊김)
let refreshing: Promise<Tokens | null> | null = null;

async function doRefresh(refreshToken: string): Promise<Tokens | null> {
  const res = await send('POST', '/auth/refresh', { body: { refreshToken } }, null);
  const body = await readBody(res);
  if (res.ok) {
    const tokens = toTokens(body as TokenPairResponse);
    await saveTokens(tokens);
    return tokens;
  }
  if (res.status >= 500) throw parseApiError(res.status, body);
  // 만료·폐기·재사용: 다시 로그인해야 함
  await clearTokens();
  expiredListeners.forEach((cb) => cb());
  return null;
}

function refresh(refreshToken: string): Promise<Tokens | null> {
  refreshing ??= doRefresh(refreshToken).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** 유효한 access token. 곧 끝나면 갱신. 로그인 안 했거나 갱신에 실패하면 null */
export async function getAccessToken(): Promise<string | null> {
  const tokens = await loadTokens();
  if (!tokens) return null;
  if (tokens.expiresAt - Date.now() > REFRESH_MARGIN_MS) return tokens.accessToken;
  return (await refresh(tokens.refreshToken))?.accessToken ?? null;
}

export async function request<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const useAuth = options.auth !== false;
  let token = useAuth ? await getAccessToken() : null;
  if (useAuth && !token) throw new ApiError(401, 'UNAUTHORIZED', '로그인이 필요해요');

  let res = await send(method, path, options, token);
  if (res.status === 401 && useAuth) {
    // 서버가 토큰을 거절함: 한 번 갱신해서 다시 시도
    const used = (await loadTokens())?.refreshToken;
    const fresh = used ? await refresh(used) : null;
    if (!fresh) throw new ApiError(401, 'UNAUTHORIZED', '로그인이 필요해요');
    token = fresh.accessToken;
    res = await send(method, path, options, token);
  }

  const body = await readBody(res);
  if (!res.ok) throw parseApiError(res.status, body);
  return body as T;
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown, options?: Pick<RequestOptions, 'auth'>) =>
    request<T>('POST', path, { body: body ?? {}, ...options }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body: body ?? {} }),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
};
