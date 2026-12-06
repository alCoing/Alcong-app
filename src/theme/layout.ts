/** 간격 — Figma 화면 폭 402 기준 */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  /** 화면 좌우 여백 */
  screen: 20,
} as const;

/** 모서리 반경 — Figma 값 */
export const radius = {
  /** 폴라로이드 */
  polaroid: 3,
  /** 포스트잇 메모 (오늘 기분) */
  note: 4,
  /** 오늘의 주제 카드 */
  card: 10,
  /** D-day 커버 */
  cardLarge: 12,
  /** 큰 버튼 (로그인) */
  button: 14,
  /** 탭바 */
  tabBar: 18,
  /** 알약 버튼, 말풍선, 스티키 */
  pill: 20,
  full: 999,
} as const;

/** 외곽선 두께 */
export const borderWidth = {
  hairline: 1,
  dashed: 1.5,
} as const;

/** 탭바 — Figma TabBar 130:162 */
export const tabBar = {
  height: 70,
  sideInset: 16,
} as const;
