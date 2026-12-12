/** 개발 서버 주소 (Railway). `EXPO_PUBLIC_API_URL`로 바꿀 수 있습니다. 끝의 `/`는 뗍니다 */
const DEFAULT_API_URL = 'https://api-production-d51aaef4.up.railway.app';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

/** REST 기본 경로 */
export const API_BASE = `${API_URL}/v1`;

/** Socket.IO 네임스페이스 */
export const SOCKET_URL = `${API_URL}/rt`;

/** 무료 플랜 서버가 잠들어 있다 깨어나는 시간까지 기다림 */
export const REQUEST_TIMEOUT_MS = 30_000;
