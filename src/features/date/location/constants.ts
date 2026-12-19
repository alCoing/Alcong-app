/**
 * 위치 기록 기준값. 포그라운드와 (이후) 백그라운드 추적이 같이 쓴다.
 * 걷는 속도(약 1.4m/s)에서 10m마다 한 점이면 7초 간격이라 경로 모양이 충분히 남고,
 * 가만히 있을 때는 distanceInterval 때문에 점이 늘지 않아 배터리와 저장 용량을 아낀다.
 */
export const TRACKING = {
  /** 이만큼 움직였을 때만 새 위치를 받는다 (미터) */
  distanceIntervalM: 10,
  /** 안드로이드에서 위치를 확인하는 최소 간격 (밀리초) */
  timeIntervalMs: 5000,
} as const;

/** 이보다 정확도가 나쁜(값이 큰) 위치는 버린다 (미터). 실내·도심 건물 사이의 튀는 값을 거른다 */
export const MAX_ACCURACY_M = 50;
/** 직전 점보다 이만큼도 안 움직였고 시간도 이만큼 안 지났으면 같은 점으로 본다 */
export const MIN_STEP_M = 3;
export const MIN_STEP_MS = 2000;
/** 직전 점에서 이 속도(m/s)를 넘게 날아가면 GPS 튐으로 보고 버린다 (시속 약 200km) */
export const MAX_SPEED_MS = 55;

/** 안드로이드 포그라운드 서비스 알림 (백그라운드 추적 중 계속 보인다) */
export const FOREGROUND_NOTIFICATION = {
  title: '데이트 기록 중',
  body: '이동 경로를 기록하고 있어요. 앱에서 데이트를 끝내면 멈춰요.',
} as const;

/** 백그라운드 위치 태스크 이름 */
export const LOCATION_TASK_NAME = 'alcong-date-location';
