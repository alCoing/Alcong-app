import type { TextStyle } from 'react-native';

/**
 * 폰트: 온글잎 박다현체 (Figma 표기 "Ownglyph PDH"). 앱의 모든 글자에 이 폰트 하나를 씁니다.
 * 파일: assets/fonts/OwnglyphPDH.ttf — src/app/_layout.tsx에서 useFonts로 불러옵니다.
 */
export const fontFamily = {
  hand: 'OwnglyphPDH',
} as const;

/**
 * 글자 크기 단계 — Figma에서 쓰인 값 (lineHeight는 Figma "normal" ≈ 1.2배).
 * 이름은 용도 기준입니다.
 */
export const typography = {
  /** 로그인 "알콩" 로고 */
  logo: { fontSize: 96 },
  /** D-day 숫자 "97일" */
  hero: { fontSize: 48 },
  /** 초대 코드 "JWG6ST" */
  code: { fontSize: 50, letterSpacing: 8 },
  /** 화면 제목 "알콩", "오늘의 주제" */
  title: { fontSize: 34 },
  /** 온보딩 큰 제목 "민지님, 반가워요" (줄 간격 1.15) */
  pageTitle: { fontSize: 32, lineHeight: 37 },
  /** 큰 강조 "내 책상 위", "둘이서 쓰는 그림일기" */
  display: { fontSize: 30 },
  /** 바텀시트 제목, 휠 선택기 선택 줄 */
  sheetTitle: { fontSize: 28 },
  /** 다이얼로그 제목, 주제 기록 카드 제목 */
  dialogTitle: { fontSize: 26 },
  /** 펫 이름 "콩떡" */
  headline: { fontSize: 24 },
  /** 섹션 문구 "오늘도 같이 그려볼까?" */
  subtitle: { fontSize: 22 },
  /** 버튼 라벨 */
  button: { fontSize: 20 },
  /** 카드 제목 "오늘 기분" */
  cardTitle: { fontSize: 19 },
  /** 입력창 글자, 입력 라벨 */
  input: { fontSize: 18 },
  /** 본문 */
  body: { fontSize: 17 },
  /** 칩, 스탬프 */
  label: { fontSize: 16 },
  /** 보조 본문, 강조 캡션 */
  callout: { fontSize: 15 },
  /** 작은 캡션 */
  caption: { fontSize: 14 },
  /** 탭 라벨, 날짜, 약관 */
  footnote: { fontSize: 13 },
} as const satisfies Record<string, TextStyle>;

export type TypographyToken = keyof typeof typography;
