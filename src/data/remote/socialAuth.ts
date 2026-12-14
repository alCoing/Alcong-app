import Constants, { ExecutionEnvironment } from 'expo-constants';

import type { Provider } from '@/types';

import { ApiError } from './errors';

/** 카카오 로그인 SDK가 돌려주는 값 중 서버에 보내는 것 */
interface KakaoModule {
  login: () => Promise<{ accessToken: string }>;
  logout: () => Promise<unknown>;
}

/**
 * 카카오 SDK는 네이티브 모듈이라 Expo Go에는 없습니다. 개발 빌드에서만 불러오고,
 * 불러오는 시점을 로그인할 때로 미뤄서 Expo Go에서도 앱이 켜지게 합니다.
 */
function loadKakao(): KakaoModule {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new ApiError(
      0,
      'SOCIAL_LOGIN_NOT_READY',
      '카카오 로그인은 Expo Go에서 쓸 수 없어요. 개발 빌드로 실행해 주세요',
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@react-native-seoul/kakao-login') as KakaoModule;
}

/**
 * 소셜 로그인에서 받은 토큰 (카카오: access token / 애플: identity token / 구글: ID token).
 * 지금은 카카오만 연결돼 있습니다. 애플·구글은 개발 빌드에서 붙입니다.
 * `EXPO_PUBLIC_DEV_SOCIAL_TOKEN`은 서버가 개발용 토큰을 받게 열어 둔 경우에만 씁니다.
 */
export async function getSocialToken(provider: Provider): Promise<string> {
  const dev = process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
  if (dev) return dev;
  if (provider === 'kakao') {
    try {
      return (await loadKakao().login()).accessToken;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      // 사용자가 로그인 창을 닫은 경우 등
      throw new ApiError(0, 'SOCIAL_LOGIN_CANCELED', '카카오 로그인을 하지 못했어요');
    }
  }
  throw new ApiError(0, 'SOCIAL_LOGIN_NOT_READY', '이 로그인은 아직 준비 중이에요');
}

/** 로그아웃·탈퇴 때 카카오 쪽 로그인 상태도 지움. 실패해도 앱 로그아웃은 진행 */
export async function clearSocialSession(): Promise<void> {
  try {
    await loadKakao().logout();
  } catch {
    // Expo Go이거나 카카오로 로그인하지 않았으면 할 일이 없음
  }
}
