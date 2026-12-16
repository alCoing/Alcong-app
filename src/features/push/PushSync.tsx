import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { dataSource, repositories } from '@/data';

import { loadFcmMessaging } from './fcm';
import { loadNotifications, type NotificationResponse } from './notifications';
import { pushTarget } from './target';

/** FCM 기본 채널 (app.json의 `defaultChannel`과 같은 값) */
const CHANNEL_ID = 'default';

/** 이미 이동한 알림. 같은 알림 응답이 다시 올 때 두 번 이동하지 않음 */
let handledId: string | null = null;

function open(response: NotificationResponse | null) {
  if (!response) return;
  const { identifier } = response.notification.request;
  if (handledId === identifier) return;
  handledId = identifier;
  const href = pushTarget(response.notification.request.content.data);
  if (href) router.push(href);
}

/**
 * 푸시 알림을 켭니다. 앱 단계가 `app`일 때만 그립니다.
 * - 알림 권한을 묻고, 기기 푸시 토큰을 서버에 등록 (토큰이 바뀌면 다시 등록)
 * - 앱이 켜져 있을 때도 알림을 보여 줌
 * - 알림을 누르면 종류에 맞는 화면으로 이동 (앱이 꺼져 있을 때 눌러서 켜진 경우 포함)
 */
export function PushSync() {
  useEffect(() => {
    // 목업은 서버가 없어서 권한 요청과 토큰 등록을 하지 않음
    if (dataSource !== 'remote') return;
    const notifications = loadNotifications();
    if (!notifications) return;

    notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });

    const register = (token: unknown) => {
      if (typeof token !== 'string' || !token) return;
      repositories.auth.registerPushToken(token).catch((e) => {
        if (__DEV__) console.warn('푸시 토큰 등록 실패', e);
      });
    };

    // iOS는 APNs 토큰 대신 FCM 토큰을 씀 (서버가 FCM으로만 보냄)
    const fcm = Platform.OS === 'ios' ? loadFcmMessaging() : null;
    const tokenSub = fcm
      ? { remove: fcm.onTokenRefresh(register) }
      : notifications.addPushTokenListener((t) => register(t.data));
    const tapSub = notifications.addNotificationResponseReceivedListener(open);
    // 앱이 꺼져 있을 때 알림을 눌러 켜진 경우
    notifications.getLastNotificationResponseAsync().then(open, () => {});

    (async () => {
      // Android 13 이상은 알림 채널이 있어야 권한 창이 뜸 (iOS는 아무 일도 하지 않음)
      await notifications
        .setNotificationChannelAsync(CHANNEL_ID, {
          name: '알콩 알림',
          importance: notifications.AndroidImportance.HIGH,
        })
        .catch(() => {});
      let permission = await notifications.getPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await notifications.requestPermissionsAsync();
      }
      if (!permission.granted) return;
      register(fcm ? await fcm.getToken() : (await notifications.getDevicePushTokenAsync()).data);
    })().catch((e) => {
      if (__DEV__) console.warn('푸시 설정 실패', e);
    });

    return () => {
      tokenSub.remove();
      tapSub.remove();
    };
  }, []);

  return null;
}
