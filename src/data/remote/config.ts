/** 개발 서버 주소 (Railway). `EXPO_PUBLIC_API_URL`로 바꿀 수 있습니다. 끝의 `/`는 뗍니다 */
const DEFAULT_API_URL = 'https://api-production-d51aaef4.up.railway.app';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL).replace(/\/+$/, '');

/** REST 기본 경로 */
export const API_BASE = `${API_URL}/v1`;

/** Socket.IO 네임스페이스 */
export const SOCKET_URL = `${API_URL}/rt`;

/** 무료 플랜 서버가 잠들어 있다 깨어나는 시간까지 기다림 */
export const REQUEST_TIMEOUT_MS = 30_000;

/** 구글 로그인 클라이언트 ID. 앱 안에 들어가는 공개 값입니다 (서버가 이 ID들로 ID 토큰을 검증) */
export const GOOGLE_WEB_CLIENT_ID =
  '100333228205-nt64nqk4jpjppbhl0fjsas6vdc63o0or.apps.googleusercontent.com';
export const GOOGLE_IOS_CLIENT_ID =
  '100333228205-dssif7qjaqhb4mr6qguht7f4ckb446nm.apps.googleusercontent.com';

/** 카카오 네이티브 앱 키와 iOS 번들 ID. 앱 안에 들어가는 공개 값입니다 (app.json 플러그인 설정과 같은 값) */
export const KAKAO_NATIVE_APP_KEY = '48bf5d66fdc68efb10154723d96a8195';
export const IOS_BUNDLE_ID = 'com.alcong.app';
