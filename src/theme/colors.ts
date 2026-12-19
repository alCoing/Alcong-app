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

  /** 카드·버튼 외곽선 — 연필로 그은 듯한 진한 선 */
  line: '#3A3631',
  /** 점선 외곽선 (빈 기분 슬롯) */
  lineDashed: '#8F887E',

  /** 손그림 파스텔 면 — 하늘 */
  sky: '#DCEBFF',
  /** 손그림 파스텔 면 — 버터 노랑 */
  butter: '#FFF1BD',
  /** 손그림 파스텔 면 — 민트 */
  mint: '#D7F0CB',
  /** 손그림 파스텔 면 — 살구 */
  peach: '#FFE2CC',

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
  /** 중간 핑크 (세그먼트 탭 선택, 상대 이름 칩) */
  primaryLight: '#FFC2D6',
  /** 지도에서 상대가 기록한 이동 경로 (내 경로는 primary 핑크) */
  routePartner: '#4F8FE0',
  /** 초록 (접속 중 표시, 초록 칩) */
  leaf: '#7DBB6E',
  /** 노랑 하이라이트 (선택된 펜 굵기) */
  highlight: '#FFE36E',
  /** 완료 안내 배경 */
  successSoft: '#E7F5E1',
  /** 완료 안내 글자 */
  success: '#3E7D33',

  /** 비활성 버튼 면 */
  disabled: '#EFEFEF',
  /** 비활성 버튼 외곽선, 바텀시트 손잡이 */
  disabledLine: '#D4D6DB',
  /** 목록 구분선 */
  divider: '#E6E7EA',
  /** 휠 선택기에서 선택 안 된 줄 */
  pickerFaded: '#C4C6CC',
  /** 읽지 않은 알림 배경 */
  unread: '#FFFDF0',
  /** 폴라로이드 안 사진 배경 (주제 기록) */
  photo: '#F7F8FA',
  /** 캔버스 모눈선 */
  canvasGrid: '#E6EDF6',
  /** 캔버스 안내 글자 */
  canvasHint: '#B5BAC4',
  /** 수첩 표지 천 (연한 핑크) */
  notebookCover: '#F9D6E0',
  /** 수첩 표지 책등 */
  notebookSpine: '#EFA9BF',
  /** 수첩 속지 */
  notebookPaper: '#FFFEF9',
  /** 수첩 속지 줄·바인딩 구멍 */
  notebookRule: '#E9DECB',
  /** 마스킹 테이프 (노랑, 반투명) */
  tapeYellow: 'rgba(255, 226, 120, 0.78)',
  /** 마스킹 테이프 (핑크, 반투명) */
  tapePink: 'rgba(255, 170, 200, 0.72)',
  /** 마스킹 테이프 (하늘, 반투명) */
  tapeSky: 'rgba(170, 205, 250, 0.75)',
  /** 페이지가 넘어갈 때 아래 페이지에 드리우는 그림자 */
  pageShade: '#3A3631',
  /** 펫 방 벽 (131:290) */
  roomWall: '#FFF3F6',
  /** 펫 방 벽 줄무늬 */
  roomStripe: 'rgba(255, 227, 236, 0.7)',
  /** 펫 방 바닥 */
  roomFloor: '#F3DCE1',
  /** 방에 깐 동그란 러그 */
  rug: '#F7B8CC',
  /** 위젯 미리보기를 담는 연보라 판 (142:131) */
  widgetTray: '#F3F1FA',
  /** 잠금화면 미리보기 바탕 */
  lockScreen: '#2B2D33',
  /** 잠금화면 위젯 칸 */
  lockTile: 'rgba(255, 255, 255, 0.18)',
  /** 바텀시트·다이얼로그 뒤 어두운 막 (ink 45%) */
  dim: 'rgba(35, 37, 43, 0.45)',

  white: '#FFFFFF',
  kakao: '#FEE500',
  apple: '#111111',
} as const;

export type ColorToken = keyof typeof colors;
