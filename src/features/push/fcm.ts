import Constants, { ExecutionEnvironment } from 'expo-constants';

export interface FcmMessaging {
  getToken: () => Promise<string>;
  onTokenRefresh: (listener: (token: string) => void) => () => void;
}

/** 쓰는 부분만 적은 `@react-native-firebase/messaging` (v22부터는 모듈식 함수만 있음) */
interface FirebaseMessagingModule {
  getMessaging: () => unknown;
  getToken: (messaging: unknown) => Promise<string>;
  onTokenRefresh: (messaging: unknown, listener: (token: string) => void) => () => void;
}

/**
 * iOS의 FCM 토큰. 서버가 FCM으로만 보내서, iOS도 APNs 토큰 대신 Firebase가 바꿔 준 FCM 토큰을 씁니다.
 * (`expo-notifications`는 iOS에서 APNs 토큰만 줍니다.) Expo Go에서는 네이티브 모듈이 없어 null.
 * 불러오는 시점을 쓸 때로 미뤄서 Expo Go에서도 앱이 켜지게 합니다.
 */
export function loadFcmMessaging(): FcmMessaging | null {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fb = require('@react-native-firebase/messaging') as FirebaseMessagingModule;
  const messaging = fb.getMessaging();
  return {
    getToken: () => fb.getToken(messaging),
    onTokenRefresh: (listener) => fb.onTokenRefresh(messaging, listener),
  };
}
