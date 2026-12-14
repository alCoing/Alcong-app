import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

import type { Provider } from '@/types';

import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from './config';
import { ApiError } from './errors';
import { kakaoWebLogin } from './kakaoWebLogin';

/** 카카오 로그인 SDK가 돌려주는 값 중 서버에 보내는 것 */
interface KakaoModule {
  login: () => Promise<{ accessToken: string }>;
  logout: () => Promise<unknown>;
}

/** 애플 로그인 SDK 중 쓰는 부분 (iOS 전용) */
interface AppleModule {
  isAvailableAsync: () => Promise<boolean>;
  signInAsync: (options: {
    requestedScopes: number[];
  }) => Promise<{ identityToken: string | null }>;
  AppleAuthenticationScope: { FULL_NAME: number; EMAIL: number };
}

/** 구글 로그인 SDK 중 쓰는 부분 */
interface GoogleModule {
  GoogleSignin: {
    configure: (options: { webClientId: string; iosClientId: string }) => void;
    hasPlayServices: () => Promise<boolean>;
    signIn: () => Promise<
      { type: 'success'; data: { idToken: string | null } } | { type: 'cancelled' }
    >;
    signOut: () => Promise<unknown>;
  };
}

/**
 * 카카오·구글 SDK는 네이티브 모듈이라 Expo Go에는 없습니다. 개발 빌드에서만 불러오고,
 * 불러오는 시점을 로그인할 때로 미뤄서 Expo Go에서도 앱이 켜지게 합니다.
 */
function assertNativeBuild() {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new ApiError(
      0,
      'SOCIAL_LOGIN_NOT_READY',
      '소셜 로그인은 Expo Go에서 쓸 수 없어요. 개발 빌드로 실행해 주세요',
    );
  }
}

function loadKakao(): KakaoModule {
  assertNativeBuild();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('@react-native-seoul/kakao-login') as KakaoModule;
}

function loadApple(): AppleModule {
  assertNativeBuild();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-apple-authentication') as AppleModule;
}

function loadGoogle(): GoogleModule['GoogleSignin'] {
  assertNativeBuild();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { GoogleSignin } = require('@react-native-google-signin/google-signin') as GoogleModule;
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID });
  return GoogleSignin;
}

/**
 * 소셜 로그인에서 받은 토큰 (카카오: access token / 애플: identity token / 구글: ID token).
 * 카카오·구글·애플(iOS) 모두 개발 빌드에서 동작합니다.
 * `EXPO_PUBLIC_DEV_SOCIAL_TOKEN`은 서버가 개발용 토큰을 받게 열어 둔 경우에만 씁니다.
 */
export async function getSocialToken(provider: Provider): Promise<string> {
  const dev = process.env.EXPO_PUBLIC_DEV_SOCIAL_TOKEN;
  if (dev) return dev;
  if (provider === 'kakao') {
    // iOS는 카카오 SDK 로그인 중 앱이 종료돼서 웹 OAuth로 합니다 (#61)
    if (Platform.OS === 'ios') {
      return kakaoWebLogin();
    }
    try {
      return (await loadKakao().login()).accessToken;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      console.warn('[kakao login]', e);
      // 사용자가 로그인 창을 닫은 경우 등
      throw new ApiError(0, 'SOCIAL_LOGIN_CANCELED', '카카오 로그인을 하지 못했어요');
    }
  }
  if (provider === 'google') {
    try {
      const google = loadGoogle();
      await google.hasPlayServices();
      const res = await google.signIn();
      if (res.type === 'success' && res.data.idToken) return res.data.idToken;
    } catch (e) {
      if (e instanceof ApiError) throw e;
      console.warn('[google login]', e);
    }
    // 사용자가 로그인 창을 닫았거나 ID 토큰을 못 받은 경우
    throw new ApiError(0, 'SOCIAL_LOGIN_CANCELED', '구글 로그인을 하지 못했어요');
  }
  try {
    const apple = loadApple();
    if (!(await apple.isAvailableAsync())) {
      throw new ApiError(0, 'SOCIAL_LOGIN_NOT_READY', '이 기기에서는 Apple 로그인을 쓸 수 없어요');
    }
    const credential = await apple.signInAsync({
      requestedScopes: [
        apple.AppleAuthenticationScope.FULL_NAME,
        apple.AppleAuthenticationScope.EMAIL,
      ],
    });
    if (credential.identityToken) return credential.identityToken;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    console.warn('[apple login]', e);
  }
  // 사용자가 로그인 창을 닫았거나 identity token을 못 받은 경우
  throw new ApiError(0, 'SOCIAL_LOGIN_CANCELED', 'Apple 로그인을 하지 못했어요');
}

/** 로그아웃·탈퇴 때 카카오·구글 쪽 로그인 상태도 지움. 실패해도 앱 로그아웃은 진행 */
export async function clearSocialSession(): Promise<void> {
  // Expo Go이거나 그 방법으로 로그인하지 않았으면 할 일이 없어서 실패는 무시
  try {
    await loadKakao().logout();
  } catch {}
  try {
    await loadGoogle().signOut();
  } catch {}
}
