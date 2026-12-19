/**
 * 웹(Alcong-web) 주소. 실제 주소가 정해지면 `EXPO_PUBLIC_WEB_URL`만 채우면 된다.
 * TODO: 웹 배포 주소 확정 후 EAS 환경 변수에 넣기. 비어 있으면 "전문 보기" 링크는 숨긴다.
 */
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? '').replace(/\/+$/, '');

/** 위치기반서비스 이용약관 전문 (웹 `/location-terms/`) */
export const LOCATION_TERMS_URL = WEB_URL ? `${WEB_URL}/location-terms/` : null;
