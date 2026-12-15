import type { Href } from 'expo-router';

import { toNotifKind } from '@/data/remote/mappers';
import { notificationHref } from '@/features/notification/links';

/**
 * 푸시를 눌렀을 때 갈 화면. 서버는 푸시 데이터에 `type`(알림 종류)과 `deeplink`(서버 주소)를 담아 보내는데,
 * 서버 주소는 앱 경로와 달라서 종류로 화면을 정합니다 (알림 목록과 같은 규칙).
 * 데이터가 없거나 이상하면 null (아무 데도 가지 않음).
 */
export function pushTarget(data: unknown): Href | null {
  if (!data || typeof data !== 'object') return null;
  const { type } = data as { type?: unknown };
  if (typeof type !== 'string' || !type) return null;
  return notificationHref({ kind: toNotifKind(type), link: '' });
}
