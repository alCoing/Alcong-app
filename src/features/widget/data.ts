import { addDays, dateKey, parseDateKey } from '@/lib/date';
import { dPlus } from '@/lib/dday';
import { josa } from '@/lib/text';
import type { DateKey, Pet, Timestamp, TodayTopic } from '@/types';

/**
 * 위젯이 받는 값. 위젯 코드는 따로 떨어진 런타임에서 돌아서 계산을 할 수 없으므로,
 * 화면에 쓸 글자와 숫자를 앱에서 모두 만들어 넘깁니다.
 */
export interface WidgetProps {
  /** 우리가 만난 지 N일. 사귄 날짜가 없으면 null */
  days: number | null;
  /** "97일" 또는 "♥" */
  daysText: string;
  partnerName: string;
  petName: string;
  /** 공유 폴더의 펫 그림 (file://) */
  petImage: string | null;
  /** 상대가 보낸 최신 그림 (file://). 없으면 빈 상태 */
  drawingImage: string | null;
  /** "자기의 그림" */
  drawingCaption: string;
  topicState: 'none' | 'morning' | 'one' | 'both';
  topicTitle: string;
  /** 한 명만 그렸을 때 "자기가 그렸어요" */
  topicCaption: string;
  topicImage: string | null;
  /** 잠금화면 사각형 "콩떡 배고픔 35%" */
  petStatus: string;
  /** 0~1 */
  hungerRatio: number;
  /** 잠금화면 한 줄 "♥ D+97 · 콩떡 잘 지내요" */
  lockLine: string;
}

/** 위젯을 처음 놓았을 때, 로그인 전 */
export const EMPTY_WIDGET_PROPS: WidgetProps = {
  days: null,
  daysText: '♥',
  partnerName: '',
  petName: '알콩',
  petImage: null,
  drawingImage: null,
  drawingCaption: '',
  topicState: 'none',
  topicTitle: '',
  topicCaption: '앱에서 오늘의 주제를 확인해요',
  topicImage: null,
  petStatus: '알콩과 함께해요',
  hungerRatio: 0,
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

/** 배고프다고 말하는 기준 (펫 말풍선과 같음) */
const HUNGRY = 80;

export interface WidgetSource {
  startedAt: DateKey | null;
  partnerName: string;
  pet: Pet | null;
  today: TodayTopic | null;
  /** 공유 폴더에 저장한 그림 경로 */
  images: { pet: string | null; drawing: string | null; topic: string | null };
}

/** 지금 상태로 위젯 값을 만듦 */
export function buildWidgetProps(src: WidgetSource, ts: Timestamp): WidgetProps {
  const days = src.startedAt ? dPlus(src.startedAt, ts) : null;
  const petName = src.pet?.name ?? '알콩';
  const hunger = src.pet?.hunger ?? 0;
  const partner = src.partnerName;

  const topic = src.today?.topic ?? null;
  let topicState: WidgetProps['topicState'] = 'none';
  let topicCaption = EMPTY_WIDGET_PROPS.topicCaption;
  if (topic) {
    if (topic.revealed) {
      topicState = 'both';
      topicCaption = '둘 다 완료!';
    } else if (topic.partner) {
      topicState = 'one';
      topicCaption = `${josa(partner, '이', '가')} 그렸어요`;
    } else if (topic.mine) {
      topicState = 'one';
      topicCaption = `${josa(partner, '을', '를')} 기다려요`;
    } else {
      topicState = 'morning';
      topicCaption = '오늘의 주제';
    }
  }

  const status = hunger >= HUNGRY ? '배고파요' : '잘 지내요';

  return {
    days,
    daysText: days === null ? '♥' : `${days}일`,
    partnerName: partner,
    petName,
    petImage: src.images.pet,
    drawingImage: src.images.drawing,
    drawingCaption: `${partner}의 그림`,
    topicState,
    topicTitle: topic?.title ?? '',
    topicCaption,
    topicImage: topicState === 'morning' ? null : src.images.topic,
    petStatus: src.pet?.hatched
      ? `${petName} 배고픔 ${hunger}%`
      : `${josa(petName, '이', '가')} 자라는 중`,
    hungerRatio: Math.min(1, Math.max(0, hunger / 100)),
    lockLine: days === null ? `♥ ${petName} ${status}` : `♥ D+${days} · ${petName} ${status}`,
  };
}

/**
 * 앞으로 며칠의 타임라인. 앱을 열지 않아도 자정마다 D+N이 하루씩 늘고,
 * 오늘의 주제는 새 주제를 모르므로 "앱에서 확인" 상태로 바뀝니다.
 */
export function buildWidgetTimeline(
  src: WidgetSource,
  ts: Timestamp,
  days = 7,
): { date: Date; props: WidgetProps }[] {
  const entries = [{ date: new Date(ts), props: buildWidgetProps(src, ts) }];
  const today = dateKey(ts);
  for (let i = 1; i <= days; i++) {
    const midnight = parseDateKey(addDays(today, i)).getTime();
    const props = buildWidgetProps({ ...src, today: null }, midnight);
    entries.push({ date: new Date(midnight), props });
  }
  return entries;
}
