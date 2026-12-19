import type { MascotPose } from '@/components/mascot/assets';

/** 값 치환: 문구 안의 `{name}`, `{partner}`, `{days}`, `{place}`, `{event}`가 `vars`로 바뀐다 */
export type GuideVars = Partial<
  Record<'name' | 'partner' | 'days' | 'place' | 'event' | 'count', string | number>
>;

/**
 * 얼마나 자주 보여 줄지.
 * - always: 조건이 맞을 때마다 (빈 상태, 오류, 권한 안내처럼 지금 상황을 설명하는 안내)
 * - daily: 하루에 한 번
 * - once: 처음 한 번만 (첫 사용 팁)
 */
export type GuideFrequency = 'always' | 'daily' | 'once';

export type GuideDef = {
  pose: MascotPose;
  /** 문구. 시간대마다 다르면 시(0~23)를 받는 함수 */
  text: string | ((hour: number) => string);
  frequency: GuideFrequency;
  /** "다시 보지 않기"를 보여 줄지. 한 번만 보여 주는 안내는 필요 없다 */
  dismissible?: boolean;
};

/** 아침 5~11시, 낮 11~17시, 저녁 17~22시, 밤 22~5시 */
function byTime(morning: string, day: string, evening: string, night: string) {
  return (hour: number) => {
    if (hour >= 5 && hour < 11) return morning;
    if (hour >= 11 && hour < 17) return day;
    if (hour >= 17 && hour < 22) return evening;
    return night;
  };
}

/**
 * 마스코트 안내 문구 카탈로그. 화면은 키만 가져다 쓰고 문구·표정·빈도는 여기서만 정한다.
 * 문구는 짧은 해요체로 쓴다.
 */
export const GUIDES = {
  // 홈
  'home.greeting': {
    pose: 'hello',
    text: byTime(
      '좋은 아침이에요, {name}! 오늘도 같이 기록해 봐요.',
      '{name}, 점심은 먹었어요? 우리가 만난 지 {days}일째예요.',
      '{name}, 오늘 하루는 어땠어요?',
      '{name}, 오늘도 수고했어요. 푹 자요.',
    ),
    frequency: 'daily',
    dismissible: false,
  },

  // 데이트
  'tip.firstDate': {
    pose: 'think',
    text: '데이트를 시작하면 가는 길과 머문 곳, 찍은 사진을 알아서 모아 줘요.',
    frequency: 'once',
  },
  'tip.photoPins': {
    pose: 'think',
    text: '사진 핀을 누르면 그 자리에서 찍은 사진을 볼 수 있어요. 겹친 핀은 확대하면 풀려요.',
    frequency: 'once',
  },
  'date.beforeStart': {
    pose: 'cheer',
    text: '오늘은 어디로 가 볼까요? 준비되면 시작을 눌러 줘요.',
    frequency: 'always',
  },
  'date.inProgress': {
    pose: 'hello',
    text: '길을 기록하고 있어요. 즐거운 시간 보내요!',
    frequency: 'always',
  },
  'date.ended': {
    pose: 'celebrate',
    text: '수고했어요! 오늘 데이트를 수첩에 남겨 볼까요?',
    frequency: 'always',
  },

  // 권한
  'permission.location': {
    pose: 'think',
    text: '길을 기록하려면 위치 접근이 필요해요.',
    frequency: 'always',
  },
  'permission.locationAlways': {
    pose: 'think',
    text: '화면을 꺼도 기록하려면 위치를 "항상 허용"으로 바꿔 줘요.',
    frequency: 'always',
  },
  'permission.photos': {
    pose: 'think',
    text: '데이트 중에 찍은 사진을 모으려면 사진 접근이 필요해요.',
    frequency: 'always',
  },
  'permission.locationDenied': {
    pose: 'worry',
    text: '위치를 허용하지 않으면 길을 기록할 수 없어요. 다시 한번 허용해 줄래요?',
    frequency: 'always',
  },
  'permission.locationForeground': {
    pose: 'worry',
    text: '지금은 "앱 사용 중에만"이라서 화면이 꺼지면 길이 끊겨요. "항상"으로 바꾸면 끝까지 기록할 수 있어요.',
    frequency: 'always',
  },
  'permission.locationBlocked': {
    pose: 'worry',
    text: '위치가 막혀 있어요. 설정에서 위치를 허용해 주면 길을 기록할 수 있어요.',
    frequency: 'always',
  },
  'permission.photosLimited': {
    pose: 'think',
    text: '"선택한 사진만" 허용이라 데이트 사진을 자동으로 찾을 수 없어요. 사진을 더 고르거나 직접 골라 줘요.',
    frequency: 'always',
  },
  'permission.photosDenied': {
    pose: 'worry',
    text: '사진 접근이 막혀 있어요. 허용하면 데이트 때 찍은 사진을 모아 줄게요.',
    frequency: 'always',
  },

  // 사진 모으기
  'photos.found': {
    pose: 'cheer',
    text: '데이트 중에 찍은 사진 {count}장을 찾았어요!',
    frequency: 'always',
  },
  'photos.upload': {
    pose: 'cheer',
    text: '찍은 사진 {count}장을 찾았어요. 올리고 싶지 않은 사진은 빼 줘요.',
    frequency: 'always',
  },
  'photos.done': {
    pose: 'celebrate',
    text: '사진을 다 올렸어요! 둘 다 볼 수 있어요.',
    frequency: 'always',
  },

  // 수첩
  'notebook.first': {
    pose: 'cheer',
    text: '이번 달 수첩에 첫 한마디를 남겨 볼까요?',
    frequency: 'once',
  },

  // 빈 상태
  'empty.dates': {
    pose: 'hello',
    text: '아직 데이트 기록이 없어요. 첫 데이트를 시작해 봐요!',
    frequency: 'always',
  },
  'empty.notebook': {
    pose: 'sleep',
    text: '이번 달 수첩이 비어 있어요. 사진이나 한마디를 남겨 봐요.',
    frequency: 'always',
  },
  'empty.photos': {
    pose: 'sleep',
    text: '아직 모은 사진이 없어요.',
    frequency: 'always',
  },
  'empty.chat': {
    pose: 'cheer',
    text: '첫 메시지를 보내 보세요!',
    frequency: 'always',
  },
  'couple.waiting': {
    pose: 'sleep',
    text: '{partner}이(가) 오기를 기다리고 있어요.',
    frequency: 'always',
  },

  // 오류
  'error.generic': {
    pose: 'worry',
    text: '앗, 잘 안 됐어요. 잠시 뒤에 다시 해 봐요.',
    frequency: 'always',
  },
  'error.network': {
    pose: 'worry',
    text: '인터넷이 불안정한가 봐요. 연결을 확인해 줘요.',
    frequency: 'always',
  },
  'error.location': {
    pose: 'worry',
    text: '위치를 가져오지 못했어요. 하늘이 보이는 곳에서 다시 해 봐요.',
    frequency: 'always',
  },

  // 기념일
  'anniversary.today': {
    pose: 'celebrate',
    text: '오늘은 {event}이에요! 정말 축하해요!',
    frequency: 'daily',
    dismissible: false,
  },
  'anniversary.soon': {
    pose: 'cheer',
    text: '{event}까지 {days}일 남았어요.',
    frequency: 'daily',
    dismissible: false,
  },
} as const satisfies Record<string, GuideDef>;

export type GuideKey = keyof typeof GUIDES;

/** 문구에 값 넣기. 값이 없는 자리는 그대로 두지 않고 비운다 */
export function fillTemplate(template: string, vars: GuideVars = {}): string {
  return template
    .replace(/\{(\w+)\}/g, (_, k: keyof GuideVars) => String(vars[k] ?? ''))
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** 상황 키 → 지금 보여 줄 표정과 문구 */
export function resolveGuide(key: GuideKey, vars: GuideVars = {}, hour = new Date().getHours()) {
  const def: GuideDef = GUIDES[key];
  const raw = typeof def.text === 'function' ? def.text(hour) : def.text;
  return { pose: def.pose, text: fillTemplate(raw, vars), dismissible: def.dismissible ?? false };
}
