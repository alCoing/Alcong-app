import type { Href } from 'expo-router';

import type { Notif, NotifKind } from '@/types';

/** 알림이 열 수 있는 화면. 서버(푸시)가 보낸 경로도 이 안에서만 엽니다 */
const ALLOWED: readonly string[] = [
  '/',
  '/topic',
  '/topic/history',
  '/drawing',
  '/drawing/history',
  '/chat',
  '/pet',
  '/notifications',
  '/settings',
];

/** 경로가 없거나 모르는 경로일 때 종류별 기본 화면 */
const FALLBACK: Record<NotifKind, string> = {
  drawing: '/drawing/history',
  chat: '/chat',
  topic: '/topic',
  drawingNow: '/drawing',
  pet: '/pet',
  anniversary: '/',
  couple: '/settings',
};

/**
 * 알림을 눌렀을 때 갈 화면. 알림 목록, 앱 안 배너, (서버 연동 뒤) 푸시 알림이 함께 씁니다.
 * 쿼리(`?`)나 해시는 떼고 정해진 화면만 엽니다.
 */
export function notificationHref(n: Pick<Notif, 'kind' | 'link'>): Href {
  const raw = (n.link ?? '').split(/[?#]/)[0];
  if (!raw) return FALLBACK[n.kind] as Href;
  const path = raw.replace(/\/+$/, '') || '/';
  return (ALLOWED.includes(path) ? path : FALLBACK[n.kind]) as Href;
}
