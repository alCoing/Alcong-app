import type { Provider } from '@/types';

import { ApiError } from './errors';

/**
 * 소셜 로그인에서 받은 토큰 (카카오: access token / 애플: identity token / 구글: ID token).
 * 네이티브 로그인 SDK는 Expo Go에 없어서 개발 빌드에서 붙입니다. 그때까지는 이 함수만 바꾸면 됩니다.
 * `EXPO_PUBLIC_DEV_SOCIAL_TOKEN`은 서버가 개발용 토큰을 받게 열어 둔 경우에만 씁니다.
 */
export async function getSocialToken(provider: Provider): Promise<string> {
  void provider;
  const dev = process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
  if (dev) return dev;
  throw new ApiError(0, 'SOCIAL_LOGIN_NOT_READY', '소셜 로그인은 아직 준비 중이에요');
}
