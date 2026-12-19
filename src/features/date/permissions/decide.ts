import type { LocationAccess } from '../location/permissions';

/**
 * 위치 권한 흐름의 판단만 모은 순수 함수. 화면과 시스템 팝업은 이 결과를 따른다.
 *
 * 플랫폼 차이 (코드와 문구에 반영)
 * - iOS: "항상 허용"을 처음 요청하면 시스템이 "앱 사용 중에만 허용"을 먼저 보여 주고, 나중에 앱을 쓰다가 "항상으로 바꿀까요?"를 한 번 더 묻는다.
 *   그래서 요청 직후에는 앱 사용 중 상태일 수 있다. 한 번 거절하면 앱에서 다시 물을 수 없어 설정으로 보내야 한다.
 * - Android: 11 이상은 "항상 허용"을 팝업이 아니라 설정 화면에서만 고를 수 있다 (앱 사용 중 허용 뒤에 따로 요청).
 *   "다시 묻지 않기"까지 선택하면 canAskAgain이 false가 된다.
 */

export type StartStep = 'terms' | 'guide' | 'ready';

/**
 * 데이트 시작 버튼을 눌렀을 때 다음에 갈 곳.
 * - 위치정보 이용약관 동의가 없으면 동의 화면부터
 * - 권한이 부족하면 안내 화면 (이미 "앱 사용 중에만"으로 계속하기로 정했으면 건너뜀)
 */
export function decideStartStep(input: {
  termsAgreed: boolean;
  access: LocationAccess;
  foregroundOnlyChosen: boolean;
}): StartStep {
  if (!input.termsAgreed) return 'terms';
  const { access } = input;
  if (access.status !== 'granted') return 'guide';
  if (access.background || input.foregroundOnlyChosen) return 'ready';
  return 'guide';
}

/** 권한 결과를 안내 화면이 다루는 네 가지로 나눈다 */
export type LocationOutcome = 'full' | 'foreground' | 'denied' | 'blocked';

export function classifyAccess(access: LocationAccess): LocationOutcome {
  if (access.status === 'granted') return access.background ? 'full' : 'foreground';
  return access.status === 'blocked' ? 'blocked' : 'denied';
}

/** 안내 화면의 모습. intro는 시스템 팝업 전 첫 안내 */
export type GuideView = 'intro' | 'denied' | 'foreground' | 'blocked';

export type AfterRequest = { kind: 'start' } | { kind: 'show'; view: Exclude<GuideView, 'intro'> };

/** 시스템 권한 요청 직후: 다 허용됐으면 시작, 아니면 이유를 다시 안내 */
export function decideAfterRequest(access: LocationAccess): AfterRequest {
  const outcome = classifyAccess(access);
  return outcome === 'full' ? { kind: 'start' } : { kind: 'show', view: outcome };
}

/** 각 화면에서 고를 수 있는 선택지 */
export interface GuideChoices {
  /** 시스템 권한 팝업을 다시 띄움 */
  retry: boolean;
  openSettings: boolean;
  /** "그래도 사용 중에만 기록하기": 앱 사용 중 권한이 있을 때만 */
  foregroundOnly: boolean;
}

export function choicesFor(view: GuideView): GuideChoices {
  switch (view) {
    case 'intro':
      return { retry: true, openSettings: false, foregroundOnly: false };
    case 'denied':
      return { retry: true, openSettings: false, foregroundOnly: false };
    case 'foreground':
      return { retry: false, openSettings: true, foregroundOnly: true };
    case 'blocked':
      // 다시 묻지 않기: 설정으로 가는 길밖에 없다
      return { retry: false, openSettings: true, foregroundOnly: false };
  }
}

/** "항상 허용"으로 바꾸는 설정 경로 안내 (플랫폼마다 메뉴 이름이 다르다) */
export function settingsPathHint(os: 'ios' | 'android' | string): string {
  return os === 'ios'
    ? '설정 › 알콩 › 위치 › "항상"을 골라 주세요.'
    : '설정 › 앱 › 알콩 › 권한 › 위치 › "항상 허용"을 골라 주세요.';
}
