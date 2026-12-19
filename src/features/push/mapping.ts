import type { NotifKind } from '@/types';

/**
 * 서버 알림 `type`·`deeplink`과 앱을 이어 주는 단일 표.
 * 서버(alCoing/Alcong-server #35)가 확정하면 이 파일만 고치면 된다.
 *
 * TODO(서버): 서버 이슈 #35에는 `DATE_STARTED`, `DATE_SUMMARY_READY`, `JOURNAL_UPDATED`가 적혀 있다.
 * 앱은 수첩을 "notebook"이라 부르지만 서버 이름(JOURNAL)을 그대로 따르고, 딥링크 모양은 아직 없어
 * 아래 `DEEPLINK_PATTERNS`로 가정했다.
 */
export const NOTIF_TYPE_TO_KIND: Record<string, NotifKind> = {
  CHAT_MESSAGE: 'chat',
  ANNIVERSARY: 'anniversary',
  COUPLE_CONNECTED: 'couple',
  COUPLE_DISCONNECTED: 'couple',
  PARTNER_DELETED: 'couple',
  DATE_STARTED: 'dateStart',
  DATE_SUMMARY_READY: 'dateSummary',
  JOURNAL_UPDATED: 'notebook',
};

/**
 * 서버 딥링크(`alcong://date/123` 등) → 앱 경로. 앞의 주소 체계는 보지 않고 경로 모양만 본다.
 * 위쪽부터 맞는 첫 규칙을 쓴다.
 */
const DEEPLINK_PATTERNS: { test: RegExp; to: (m: RegExpMatchArray) => string }[] = [
  { test: /^date\/active$/, to: () => '/date/active' },
  { test: /^date\/([\w-]+)$/, to: (m) => `/date/${m[1]}` },
  { test: /^notebook\/([\w-]+)$/, to: (m) => `/notebook?page=${m[1]}` },
  { test: /^notebook$/, to: () => '/notebook' },
  { test: /^chat$/, to: () => '/chat' },
];

/** 앱이 모르는 모양이면 null (종류별 기본 화면으로 보낸다) */
export function deeplinkToPath(deeplink: string | null | undefined): string | null {
  if (!deeplink) return null;
  const path = deeplink
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
    .split(/[?#]/)[0]
    .replace(/^\/+|\/+$/g, '');
  for (const { test, to } of DEEPLINK_PATTERNS) {
    const m = path.match(test);
    if (m) return to(m);
  }
  return null;
}
