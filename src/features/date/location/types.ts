/** 기기에서 받은 위치 한 점 */
export interface LocationFix {
  lat: number;
  lng: number;
  /** 미터. 모르면 null */
  accuracy: number | null;
  /** m/s. 모르면 null */
  speed: number | null;
  recordedAt: number;
}

/**
 * 위치를 받는 곳. 포그라운드(`expo-location`), 가짜 이동 경로(개발자 패널),
 * 이후 백그라운드 추적이 같은 인터페이스를 구현합니다. 화면은 어떤 구현인지 모릅니다.
 */
export interface LocationSource {
  /** 위치 받기를 시작. 돌려준 함수를 부르면 멈춤. 시작하지 못하면 reject */
  subscribe(onFix: (fix: LocationFix) => void): Promise<() => void>;
}
