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
