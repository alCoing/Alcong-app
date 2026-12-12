import * as SecureStore from 'expo-secure-store';

const KEY = 'alcong.tokens';

export interface Tokens {
  accessToken: string;
  refreshToken: string;
  /** access token 만료 시각 (epoch ms) */
  expiresAt: number;
}

let cache: Tokens | null | undefined;
const listeners = new Set<(tokens: Tokens | null) => void>();

export async function loadTokens(): Promise<Tokens | null> {
  if (cache !== undefined) return cache;
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    cache = raw ? (JSON.parse(raw) as Tokens) : null;
  } catch {
    cache = null;
  }
  return cache;
}

export async function saveTokens(tokens: Tokens): Promise<void> {
  cache = tokens;
  await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
  listeners.forEach((cb) => cb(tokens));
}

export async function clearTokens(): Promise<void> {
  cache = null;
  await SecureStore.deleteItemAsync(KEY).catch(() => {});
  listeners.forEach((cb) => cb(null));
}

/** 토큰이 저장되거나 지워질 때 알림 (실시간 연결이 씀) */
export function onTokensChange(cb: (tokens: Tokens | null) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
