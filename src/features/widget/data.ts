import { addDays, dateKey, formatShortDate, parseDateKey } from '@/lib/date';
import { dPlus } from '@/lib/dday';
import { formatDistance, formatDuration } from '@/lib/dateFormat';
import { formatTime } from '@/lib/time';
import type { DateKey, Timestamp } from '@/types';

/**
 * 위젯이 받는 값. 위젯 코드는 따로 떨어진 런타임에서 돌아서 계산을 할 수 없으므로,
 * 화면에 쓸 글자와 숫자를 앱에서 모두 만들어 넘깁니다.
 * 글자 값 중 최근 데이트·진행 중 정보는 없으면 빈 문자열입니다 (iOS 위젯 저장소가 null을 못 저장해서).
 *
 * TODO(서버): 서버 위젯 snapshot(#37)이 나오면 앱이 직접 만드는 대신 그 응답을 이 모양으로 바꿔 넣는다.
 */
export interface WidgetProps {
  /** 우리가 만난 지 N일. 사귄 날짜가 없으면 null */
  days: number | null;
  /** "97일" 또는 "♥" */
  daysText: string;
  partnerName: string;
  /** 잠금화면 한 줄 "♥ D+97" */
  lockLine: string;
  /** 최근 데이트 날짜 "26.11.20 금". 한 번도 없으면 빈 문자열 */
  recentDay: string;
  /** "3.2km · 2시간 10분" */
  recentMeta: string;
  /** 머문 곳 이름 몇 개 "성수 · 서울숲" */
  recentPlaces: string;
  /** 데이트 진행 중이면 "데이트 중 · 14:30 시작", 아니면 빈 문자열 */
  activeLine: string;
}

/** 위젯을 처음 놓았을 때, 로그인 전 */
export const EMPTY_WIDGET_PROPS: WidgetProps = {
  days: null,
  daysText: '♥',
  partnerName: '',
  lockLine: '♥ 알콩',
  recentDay: '',
  recentMeta: '',
  recentPlaces: '',
  activeLine: '',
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

/** 위젯에 보일 최근 데이트 (목록 항목에서 필요한 값만) */
export interface WidgetRecentDate {
  startedAt: Timestamp;
  distanceM: number;
  durationSec: number;
  placeNames: string[];
}

export interface WidgetSource {
  startedAt: DateKey | null;
  partnerName: string;
  /** 가장 최근에 끝난 데이트. 없으면 null */
  recent: WidgetRecentDate | null;
  /** 진행 중인 데이트의 시작 시각. 없으면 null */
  activeStartedAt: Timestamp | null;
}

/** 위젯 한 줄에 들어갈 머문 곳 수 */
const MAX_PLACES = 3;

/** 지금 상태로 위젯 값을 만듦 */
export function buildWidgetProps(src: WidgetSource, ts: Timestamp): WidgetProps {
  const days = src.startedAt ? dPlus(src.startedAt, ts) : null;
  return {
    days,
    daysText: days === null ? '♥' : `${days}일`,
    partnerName: src.partnerName,
    lockLine: days === null ? '♥ 알콩' : `♥ D+${days}`,
    recentDay: src.recent ? formatShortDate(dateKey(src.recent.startedAt)) : '',
    recentMeta: src.recent
      ? `${formatDistance(src.recent.distanceM)} · ${formatDuration(src.recent.durationSec)}`
      : '',
    recentPlaces: src.recent ? src.recent.placeNames.slice(0, MAX_PLACES).join(' · ') : '',
    // 위젯은 매초 다시 그릴 수 없어서 경과 시간 대신 시작 시각을 적는다
    activeLine: src.activeStartedAt ? `데이트 중 · ${formatTime(src.activeStartedAt)} 시작` : '',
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
