/**
 * 데이트·수첩 알림 만들기 (목업 전용, 서버 규칙 흉내).
 * 실제로는 서버가 요약 완료·수첩 작성 때 푸시와 알림을 만듭니다.
 */
import type { Notif } from '@/types';

import { mutateDbNow } from './db';
import { partnerLabel, pushNotif } from './rules';

/** 요약이 완성됨 → 타임라인으로. 커플이 아니면 알림 없음 */
export function notifyDateSummary(dateId: string): Promise<Notif | null> {
  return mutateDbNow((db) =>
    db.user && db.couple
      ? pushNotif(
          db,
          'dateSummary',
          '데이트 요약이 완성됐어요',
          '오늘의 길과 머문 곳을 확인해 봐요',
          `/date/${dateId}`,
        )
      : null,
  );
}

/** 상대가 수첩에 남김 → 그 수첩 페이지로 */
export function notifyNotebook(pageId: string): Promise<Notif | null> {
  return mutateDbNow((db) =>
    db.user && db.couple
      ? pushNotif(
          db,
          'notebook',
          partnerLabel(db),
          '수첩에 한마디를 남겼어요',
          `/notebook?page=${pageId}`,
        )
      : null,
  );
}
