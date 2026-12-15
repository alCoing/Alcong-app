import Constants, { ExecutionEnvironment } from 'expo-constants';

/** 쓰는 부분만 적은 `expo-notifications` 모양 */
export interface NotificationsModule {
  setNotificationHandler: (handler: {
    handleNotification: () => Promise<{
      shouldShowBanner: boolean;
      shouldShowList: boolean;
      shouldPlaySound: boolean;
      shouldSetBadge: boolean;
    }>;
  }) => void;
  setNotificationChannelAsync: (
    id: string,
    channel: { name: string; importance: number },
  ) => Promise<unknown>;
  getPermissionsAsync: () => Promise<{ granted: boolean; canAskAgain: boolean }>;
  requestPermissionsAsync: () => Promise<{ granted: boolean; canAskAgain: boolean }>;
  getDevicePushTokenAsync: () => Promise<{ data: unknown }>;
  addPushTokenListener: (listener: (token: { data: unknown }) => void) => { remove: () => void };
  addNotificationResponseReceivedListener: (listener: (response: NotificationResponse) => void) => {
    remove: () => void;
  };
  getLastNotificationResponseAsync: () => Promise<NotificationResponse | null>;
  clearLastNotificationResponseAsync: () => Promise<void>;
  AndroidImportance: { HIGH: number };
}

export interface NotificationResponse {
  notification: {
    date: number;
    request: { identifier: string; content: { data: unknown } };
  };
}

/**
 * 원격 푸시는 Expo Go에서 쓸 수 없어서(Android는 SDK 53부터) 개발 빌드에서만 불러옵니다.
 * 불러오는 시점을 쓸 때로 미뤄서 Expo Go에서도 앱이 켜지게 합니다.
 */
export function loadNotifications(): NotificationsModule | null {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('expo-notifications') as NotificationsModule;
}
