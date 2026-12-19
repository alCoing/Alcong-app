import type { Href } from 'expo-router';

import type { Notif, NotifKind } from '@/types';

/** 그대로 열 수 있는 고정 화면 */
const ALLOWED: readonly string[] = [
  '/',
  '/chat',
  '/notifications',
  '/settings',
  '/records',
  '/notebook',
  '/date/active',
];

/** `/date/<id>` 중 다른 화면 이름과 겹치는 것 (id가 아님) */
const RESERVED_DATE_IDS = ['active', 'summary', 'photos'];

/**
 * 경로가 없거나 모르는 경로일 때 종류별 기본 화면.
 * dateStart는 진행 화면이 아니라 홈으로 보낸다: 합류하려면 위치 권한·약관 확인이 필요한데
 * 그 흐름이 홈의 "합류하기" 카드에 있고, 이미 합류했다면 같은 카드가 "진행 화면으로"를 보여 준다.
 */
const FALLBACK: Record<NotifKind, string> = {
  chat: '/chat',
  anniversary: '/',
  couple: '/settings',
  dateStart: '/',
  dateSummary: '/records',
  notebook: '/notebook',
};

/** 열 수 있는 경로면 그대로(수첩은 `page`만 남김), 아니면 null */
function allowedPath(raw: string): string | null {
  const [pathPart, queryPart = ''] = raw.split('#')[0].split(/\?(.*)/s);
  const path = pathPart.replace(/\/+$/, '') || '/';
  if (ALLOWED.includes(path)) {
    if (path === '/notebook') {
      const page = new URLSearchParams(queryPart).get('page');
      if (page && /^[\w-]+$/.test(page)) return `/notebook?page=${page}`;
    }
    return path;
  }
  const date = path.match(/^\/date\/([\w-]+)$/);
  if (date && !RESERVED_DATE_IDS.includes(date[1])) return path;
  return null;
}

/**
 * 알림을 눌렀을 때 갈 화면. 알림 목록, 앱 안 배너, 푸시 알림이 함께 씁니다.
 * 정해진 화면(데이트 상세 `/date/<id>`, 수첩 페이지 `/notebook?page=<id>` 포함)만 열고,
 * 없어진 화면(주제·그림·펫)이나 모르는 경로는 종류별 기본 화면으로 갑니다.
 */
export function notificationHref(n: Pick<Notif, 'kind' | 'link'>): Href {
  const raw = n.link ?? '';
  const path = raw ? allowedPath(raw) : null;
  return (path ?? FALLBACK[n.kind]) as Href;
}
