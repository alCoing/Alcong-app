import { dateKey } from '@/lib/date';

import { GUIDES, type GuideKey } from './messages';

/** 안내 하나의 노출 기록 */
export type GuideRecord = {
  shownCount: number;
  /** 마지막으로 보여 준 시각 (ms) */
  lastShownAt: number | null;
  /** "다시 보지 않기"를 누름 */
  dismissed: boolean;
};

export type GuideState = Partial<Record<GuideKey, GuideRecord>>;

export const EMPTY_RECORD: GuideRecord = { shownCount: 0, lastShownAt: null, dismissed: false };

/**
 * 지금 이 안내를 보여 줘도 되는가 (순수 함수).
 * 다시 보지 않기를 누른 안내는 안 보이고, 빈도 규칙(once, daily)을 지킨다.
 */
export function shouldShow(key: GuideKey, state: GuideState, now: number): boolean {
  const record = state[key] ?? EMPTY_RECORD;
  if (record.dismissed) return false;
  switch (GUIDES[key].frequency) {
    case 'once':
      return record.shownCount === 0;
    case 'daily':
      return record.lastShownAt === null || dateKey(record.lastShownAt) !== dateKey(now);
    case 'always':
      return true;
  }
}

/** 보여 줬다고 기록한 새 상태 */
export function recordShown(state: GuideState, key: GuideKey, now: number): GuideState {
  const prev = state[key] ?? EMPTY_RECORD;
  return { ...state, [key]: { ...prev, shownCount: prev.shownCount + 1, lastShownAt: now } };
}

/** "다시 보지 않기" 기록 */
export function recordDismissed(state: GuideState, key: GuideKey): GuideState {
  const prev = state[key] ?? EMPTY_RECORD;
  return { ...state, [key]: { ...prev, dismissed: true } };
}
