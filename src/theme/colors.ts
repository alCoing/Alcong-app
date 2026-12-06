/**
 * 색상 토큰 — Figma "새 디자인 — 그림일기 톤"에서 추출 (로그인 130:3, 홈 130:70 기준).
 * Figma에 Variables가 없어서 화면 값에서 직접 뽑았습니다. 새 화면에서 다른 값이 나오면 여기에 추가하세요.
 */
export const colors = {
  /** 종이색 배경 */
  paper: '#FAF8F5',
  /** 카드, 버튼 면 */
  surface: '#FFFFFF',
  /** 따뜻한 흰색 칩 (헤더 날짜 칩) */
  surfaceWarm: '#FFFDF6',
  /** 그림 영역 배경 (폴라로이드 안쪽) */
  canvas: '#F4F6FA',

  /** 카드·버튼 외곽선 */
  line: '#E8E4DE',
  /** 점선 외곽선 (빈 기분 슬롯) */
  lineDashed: '#D9D4CD',

  /** 기본 글자, 아이콘 */
  ink: '#23252B',
  /** 보조 글자 (캡션, 약관) */
  inkSecondary: '#565A63',
  /** 3차 글자 ("우리가 만난 지", 레벨) */
  inkTertiary: '#6B6F7A',
  /** 비활성 탭 라벨·아이콘 */
  inkMuted: '#9A9DA6',
  /** 카운터 (0/3) */
  inkFaint: '#A3A7B0',

  /** 메인 핑크 (주요 버튼, 강조 글자, ♥) */
  primary: '#F2588F',
  /** 연한 핑크 (연속 일수 스탬프) */
  primarySoft: '#FFE3EC',
  /** 연한 핑크 2 (상대 기분 원, 활성 탭 배경) */
  primaryPale: '#FFD9E5',

  white: '#FFFFFF',
  kakao: '#FEE500',
  apple: '#111111',
} as const;

export type ColorToken = keyof typeof colors;
