import { ApiError } from './errors';
import { IOS_BUNDLE_ID, KAKAO_NATIVE_APP_KEY } from './config';

/**
 * iOS 카카오 로그인.
 * 카카오 iOS SDK로 로그인하면 iOS 개발 빌드에서 앱이 종료돼서, SDK가 하는 것과 같은 요청을 직접 합니다.
 * 1) 카카오톡이 있으면 카카오톡 앱으로 넘어가서 동의하고 돌아옴 (인가 코드)
 * 2) 카카오톡이 없으면 시스템 브라우저 세션에서 카카오계정으로 로그인
 * 받은 인가 코드는 PKCE로 액세스 토큰으로 바꿉니다.
 */

const AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
const TALK_AUTHORIZE_URL = 'kakaokompassauth://authorize';
const TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const SDK_VERSION = '2.22.7';
/** 카카오톡에서 돌아왔는데 주소가 안 오면 카카오톡이 결과를 전달하지 않은 것으로 보는 시간 */
const RETURN_WAIT_MS = 3000;
/** 카카오톡에서 아무것도 안 하고 오래 두면 포기하는 시간 */
const TALK_TIMEOUT_MS = 3 * 60 * 1000;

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

function toQuery(params: Record<string, string>): string {
  return Object.entries(params)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&');
}

/** 카카오계정(웹) 로그인 요청 주소 */
export function buildAuthorizeUrl(params: {
  appKey?: string;
  codeChallenge: string;
  osVersion: string | number;
}): string {
  const appKey = params.appKey ?? KAKAO_NATIVE_APP_KEY;
  return `${AUTHORIZE_URL}?${toQuery({
    client_id: appKey,
    redirect_uri: redirectUri(appKey),
    response_type: 'code',
    ka: kaHeader(params.osVersion),
    code_challenge: params.codeChallenge,
    code_challenge_method: 'S256',
  })}`;
}

/** 카카오톡 앱 로그인 요청 주소 */
export function buildTalkAuthorizeUrl(params: {
  appKey?: string;
  codeChallenge: string;
  osVersion: string | number;
}): string {
  const appKey = params.appKey ?? KAKAO_NATIVE_APP_KEY;
  return `${TALK_AUTHORIZE_URL}?${toQuery({
    client_id: appKey,
    redirect_uri: redirectUri(appKey),
    response_type: 'code',
    headers: JSON.stringify({ KA: kaHeader(params.osVersion) }),
    params: JSON.stringify({
      code_challenge: params.codeChallenge,
      code_challenge_method: 'S256',
    }),
  })}`;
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

function canceled(detail?: string) {
  return new ApiError(
    0,
    'SOCIAL_LOGIN_CANCELED',
    detail ? `카카오 로그인을 하지 못했어요 (${detail})` : '카카오 로그인을 하지 못했어요',
  );
}

/** 쓸 때 불러서, 이 파일을 가져오는 것만으로 네이티브 모듈이 필요하지 않게 함 */
function loadModules() {
  /* eslint-disable @typescript-eslint/no-require-imports */
  return {
    WebBrowser: require('expo-web-browser') as typeof import('expo-web-browser'),
    Crypto: require('expo-crypto') as typeof import('expo-crypto'),
    RN: require('react-native') as typeof import('react-native'),
  };
  /* eslint-enable @typescript-eslint/no-require-imports */
}

async function makePkce(Crypto: ReturnType<typeof loadModules>['Crypto']) {
  const verifier = toBase64Url(btoa(String.fromCharCode(...Crypto.getRandomBytes(48))));
  const challenge = toBase64Url(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
      encoding: Crypto.CryptoEncoding.BASE64,
    }),
  );
  return { verifier, challenge };
}

/** 인가 코드를 액세스 토큰으로 바꿈 */
async function exchangeCode(code: string, verifier: string): Promise<string> {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: toQuery({
      grant_type: 'authorization_code',
      client_id: KAKAO_NATIVE_APP_KEY,
      redirect_uri: redirectUri(),
      code,
      code_verifier: verifier,
      ios_bundle_id: IOS_BUNDLE_ID,
    }),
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

/**
 * 카카오톡 앱으로 넘어가 로그인하고 돌아온 인가 코드를 받음.
 * 카카오톡이 주소 없이 앱으로 돌려보내면(간헐적으로 생김) null을 돌려줌
 */
function loginWithTalk(
  RN: ReturnType<typeof loadModules>['RN'],
  url: string,
): Promise<{ code?: string; error?: string } | null> {
  const { Linking, AppState } = RN;
  return new Promise((resolve, reject) => {
    let done = false;
    let wentBackground = false;
    let returnTimer: ReturnType<typeof setTimeout> | undefined;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(returnTimer);
      clearTimeout(giveUp);
      linkSub.remove();
      stateSub.remove();
      fn();
    };

    const linkSub = Linking.addEventListener('url', ({ url: incoming }) => {
      if (incoming.startsWith(redirectUri())) finish(() => resolve(parseRedirect(incoming)));
    });
    // 카카오톡으로 넘어갔다가(백그라운드) 주소 없이 앱으로 돌아오면 잠깐 기다렸다가 취소로 봄
    const stateSub = AppState.addEventListener('change', (state) => {
      if (state === 'background') wentBackground = true;
      if (state === 'active' && wentBackground) {
        clearTimeout(returnTimer);
        returnTimer = setTimeout(() => finish(() => resolve(null)), RETURN_WAIT_MS);
      }
    });
    const giveUp = setTimeout(() => finish(() => reject(canceled('시간 초과'))), TALK_TIMEOUT_MS);

    Linking.openURL(url).catch(() => finish(() => reject(canceled('카카오톡을 열지 못함'))));
  });
}

/** 카카오 로그인 후 서버에 보낼 액세스 토큰을 돌려줌 */
export async function kakaoWebLogin(): Promise<string> {
  const { WebBrowser, Crypto, RN } = loadModules();
  const { verifier, challenge } = await makePkce(Crypto);
  const osVersion = RN.Platform.Version;

  const talkUrl = buildTalkAuthorizeUrl({ codeChallenge: challenge, osVersion });
  const hasTalk = await RN.Linking.canOpenURL(TALK_AUTHORIZE_URL).catch(() => false);

  let result: { code?: string; error?: string };
  if (hasTalk) {
    const talk = await loginWithTalk(RN, talkUrl);
    // 카카오톡이 결과를 돌려주지 않으면 웹으로 넘어가지 않고 알림만 띄워서 다시 시도하게 함
    if (!talk) throw canceled('카카오톡에서 결과를 받지 못했어요. 다시 시도해 주세요');
    result = talk;
  } else {
    const web = await WebBrowser.openAuthSessionAsync(
      buildAuthorizeUrl({ codeChallenge: challenge, osVersion }),
      redirectUri(),
    );
    if (web.type !== 'success') throw canceled();
    result = parseRedirect(web.url);
  }

  if (!result.code) throw canceled(result.error ?? '코드 없음');
  return exchangeCode(result.code, verifier);
}
