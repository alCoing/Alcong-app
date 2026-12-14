import { ApiError } from './errors';
import { IOS_BUNDLE_ID, KAKAO_NATIVE_APP_KEY } from './config';

/**
 * iOS 카카오 로그인.
 * 카카오 iOS SDK로 로그인하면 iOS 개발 빌드에서 앱이 종료돼서, SDK가 보내는 것과 같은 OAuth 요청
 * (인가 코드 + PKCE → 토큰 교환)을 시스템 브라우저 세션으로 직접 합니다. 카카오톡 앱 전환은 없습니다.
 */

const AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
const TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const SDK_VERSION = '2.22.7';

/** 카카오가 로그인을 시작한 앱을 알아보는 값. `origin`이 등록된 iOS 번들 ID와 맞아야 합니다 */
function kaHeader(osVersion: string | number): string {
  return `sdk/${SDK_VERSION} sdk_type/swift os/ios-${osVersion} lang/ko-KR origin/${IOS_BUNDLE_ID}`;
}

export function redirectUri(appKey: string = KAKAO_NATIVE_APP_KEY): string {
  return `kakao${appKey}://oauth`;
}

export function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function buildAuthorizeUrl(params: {
  appKey?: string;
  codeChallenge: string;
  osVersion: string | number;
}): string {
  const appKey = params.appKey ?? KAKAO_NATIVE_APP_KEY;
  const query = new URLSearchParams({
    client_id: appKey,
    redirect_uri: redirectUri(appKey),
    response_type: 'code',
    ka: kaHeader(params.osVersion),
    code_challenge: params.codeChallenge,
    code_challenge_method: 'S256',
  });
  return `${AUTHORIZE_URL}?${query.toString()}`;
}

/** 돌아온 주소에서 인가 코드나 오류를 꺼냄 */
export function parseRedirect(url: string): { code?: string; error?: string } {
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  const get = (name: string) => {
    const match = query.split('&').find((pair) => pair.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
  };
  return { code: get('code'), error: get('error') };
}

/** 카카오 로그인 후 서버에 보낼 액세스 토큰을 돌려줌 */
export async function kakaoWebLogin(): Promise<string> {
  // 모듈은 쓸 때 불러서, 이 파일을 가져오는 것만으로 네이티브 모듈이 필요하지 않게 함
  /* eslint-disable @typescript-eslint/no-require-imports */
  const WebBrowser = require('expo-web-browser') as typeof import('expo-web-browser');
  const Crypto = require('expo-crypto') as typeof import('expo-crypto');
  const { Platform } = require('react-native') as typeof import('react-native');
  /* eslint-enable @typescript-eslint/no-require-imports */

  const verifier = toBase64Url(btoa(String.fromCharCode(...Crypto.getRandomBytes(48))));
  const challenge = toBase64Url(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
      encoding: Crypto.CryptoEncoding.BASE64,
    }),
  );

  const result = await WebBrowser.openAuthSessionAsync(
    buildAuthorizeUrl({ codeChallenge: challenge, osVersion: Platform.Version }),
    redirectUri(),
  );
  if (result.type !== 'success') {
    throw new ApiError(0, 'SOCIAL_LOGIN_CANCELED', '카카오 로그인을 하지 못했어요');
  }
  const { code, error } = parseRedirect(result.url);
  if (!code) {
    throw new ApiError(
      0,
      'SOCIAL_LOGIN_CANCELED',
      `카카오 로그인을 하지 못했어요 (${error ?? '코드 없음'})`,
    );
  }

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: KAKAO_NATIVE_APP_KEY,
      redirect_uri: redirectUri(),
      code,
      code_verifier: verifier,
      ios_bundle_id: IOS_BUNDLE_ID,
    }).toString(),
  });
  const body = (await res.json().catch(() => null)) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  } | null;
  if (!res.ok || !body?.access_token) {
    throw new ApiError(
      res.status,
      'SOCIAL_LOGIN_FAILED',
      `카카오 토큰을 받지 못했어요 (${body?.error_description ?? body?.error ?? res.status})`,
    );
  }
  return body.access_token;
}
