import { addDays, dateKey, parseDateKey } from '@/lib/date';
import { dPlus } from '@/lib/dday';
import type { DateKey, Timestamp } from '@/types';

/**
 * 위젯이 받는 값. 위젯 코드는 따로 떨어진 런타임에서 돌아서 계산을 할 수 없으므로,
 * 화면에 쓸 글자와 숫자를 앱에서 모두 만들어 넘깁니다.
 * 지금은 "우리가 만난 지 D+N" 하나만 있고, 새 위젯은 이슈 #99에서 더합니다.
 */
export interface WidgetProps {
  /** 우리가 만난 지 N일. 사귄 날짜가 없으면 null */
  days: number | null;
  /** "97일" 또는 "♥" */
  daysText: string;
  partnerName: string;
  /** 잠금화면 한 줄 "♥ D+97" */
  lockLine: string;
}

/** 위젯을 처음 놓았을 때, 로그인 전 */
export const EMPTY_WIDGET_PROPS: WidgetProps = {
  days: null,
  daysText: '♥',
  partnerName: '',
  lockLine: '♥ 알콩',
};

/**
 * iOS 위젯 저장소(UserDefaults)는 null을 저장하지 못해서, 넘기면 위젯을 만드는 순간 네이티브 예외가 납니다.
 * 그래서 iOS 위젯에 넘기기 전에 null인 값은 빼고, 위젯 쪽에서는 `== null`로 비어 있음을 봅니다.
 */
export function withoutNulls(props: WidgetProps): WidgetProps {
  return Object.fromEntries(
    Object.entries(props).filter(([, value]) => value !== null),
  ) as unknown as WidgetProps;
}

export interface WidgetSource {
  startedAt: DateKey | null;
  partnerName: string;
}

/** 지금 상태로 위젯 값을 만듦 */
export function buildWidgetProps(src: WidgetSource, ts: Timestamp): WidgetProps {
  const days = src.startedAt ? dPlus(src.startedAt, ts) : null;
  return {
    days,
    daysText: days === null ? '♥' : `${days}일`,
    partnerName: src.partnerName,
    lockLine: days === null ? '♥ 알콩' : `♥ D+${days}`,
  };
}

/** 앞으로 며칠의 타임라인. 앱을 열지 않아도 자정마다 D+N이 하루씩 늘어납니다. */
export function buildWidgetTimeline(
  src: WidgetSource,
  ts: Timestamp,
  days = 7,
): { date: Date; props: WidgetProps }[] {
  const entries = [{ date: new Date(ts), props: buildWidgetProps(src, ts) }];
  const today = dateKey(ts);
  for (let i = 1; i <= days; i++) {
    const midnight = parseDateKey(addDays(today, i)).getTime();
    entries.push({ date: new Date(midnight), props: buildWidgetProps(src, midnight) });
  }
  return entries;
}
