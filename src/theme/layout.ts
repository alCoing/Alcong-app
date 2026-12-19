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
  /** 코드 입력 칸 */
  input: 12,
  /** 로그인 버튼, 입력창 */
  button: 14,
  /** 화면 하단 큰 버튼, 초대 코드 카드 */
  buttonLarge: 16,
  /** 탭바 */
  tabBar: 18,
  /** 알약 버튼, 말풍선, 스티키 */
  pill: 20,
  full: 999,
} as const;

/** 외곽선 두께 */
export const borderWidth = {
  /** 연필 선 (카드·입력창 외곽선) */
  hairline: 1.5,
  /** 점선, 비활성 버튼, 코드 입력 오류 */
  dashed: 1.5,
  /** 포커스 */
  focus: 2,
} as const;

/** 탭바 — Figma TabBar 130:162 */
export const tabBar = {
  height: 70,
  sideInset: 16,
} as const;

/** 수첩 페이지: 가로 대비 세로 비율. 읽기·꾸미기 화면이 같은 크기로 그려야 꾸밈 위치가 맞습니다 */
export const notebook = {
  pageAspect: 1.42,
} as const;
