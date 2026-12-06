/**
 * 도메인 타입. 화면, 훅, Repository가 함께 쓰는 데이터 모양입니다.
 * 서버 API 명세가 나오면 여기를 먼저 맞추고, 목업과 서버 구현을 따라 고칩니다.
 */

/** 밀리초 단위 시각 (epoch) */
export type Timestamp = number;
/** 로컬 날짜 `YYYY-MM-DD` */
export type DateKey = string;

/** 나 또는 상대. 서버의 사용자 id 대신 화면에서 쓰는 관점 */
export type Who = 'me' | 'partner';

// ---------- 인증 · 프로필 ----------

export type Provider = 'kakao' | 'apple' | 'google';

export interface User {
  id: string;
  name: string;
  provider: Provider;
  /** 프로필 사진 URI */
  photo: string | null;
}

export interface Session {
  user: User;
}

// ---------- 커플 ----------

export interface Invite {
  code: string;
  expiresAt: Timestamp;
}

export type EnterCodeError =
  /** 없는 코드 */
  | 'invalid'
  | 'expired'
  /** 이미 연결에 쓰인 코드 */
  | 'used'
  /** 내가 만든 코드 */
  | 'self'
  /** 여러 번 틀려서 잠시 잠김 */
  | 'locked';

export type EnterCodeResult =
  | { ok: true }
  | {
      ok: false;
      error: EnterCodeError;
      /** 연속으로 틀린 횟수 (잠기면 0으로 돌아감) */
      failCount: number;
      maxFails: number;
      /** 잠겼을 때 풀리는 시각 */
      lockedUntil: Timestamp | null;
    };

export interface Partner {
  id: string;
  name: string;
  photo: string | null;
}

export interface Couple {
  id: string;
  connectedAt: Timestamp;
  /** 사귄 날짜. 화면 문구는 "사귄 날짜" */
  startedAt: DateKey | null;
  /** 내가 상대를 부르는 애칭 */
  partnerNickname: string | null;
  partner: Partner;
  /** 홈 상단 "우리 사진" URI */
  photo: string | null;
  /** 커플 정보 입력을 마쳤는지 */
  setupDone: boolean;
}

export interface CoupleInfoInput {
  startedAt?: DateKey;
  partnerNickname?: string | null;
}

// ---------- 펫 ----------

/** 펫 종류 (Figma 캐릭터 이름: 알콩, 달콩, 콩콩) */
export type PetSpecies = 'alcong' | 'dalcong' | 'kongkong';

export type PetStage = 'egg' | 'baby' | 'adult';

/** 서버가 계산해서 내려주는 펫 상태 */
export interface Pet {
  name: string | null;
  hatched: boolean;
  /** 부화할 때 정해짐 */
  species: PetSpecies | null;
  stage: PetStage;
  /** 배고픔 0~100 (높을수록 배고픔) */
  hunger: number;
  /** 애정도 0~100 */
  affection: number;
  level: number;
  /** 지금 레벨 안에서 모은 경험치 */
  exp: number;
  /** 다음 레벨까지 필요한 경험치 */
  expToNext: number;
  /** 오늘 남은 돌보기 횟수 */
  careLeft: { feed: number; pat: number };
}

export type CareError = 'limit' | 'notHatched';

export type CareResult = { ok: true; pet: Pet } | { ok: false; error: CareError };

export interface ExpToday {
  gained: number;
  cap: number;
}

export interface RoomItem {
  id: string;
  name: string;
  /** 얻는 방법 ("Lv.3", "100일 보상") */
  how: string;
  unlocked: boolean;
  placed: boolean;
}

// ---------- 그림 ----------

export interface Drawing {
  id: string;
  author: Who;
  /** 이미지 URI */
  image: string;
  createdAt: Timestamp;
  source: 'canvas' | 'topic';
}

export interface Stroke {
  id: string;
  author: Who;
  color: string;
  /** 캔버스 너비 대비 굵기 */
  width: number;
  erase: boolean;
  /** [x0, y0, x1, y1, ...] 0~1로 정규화한 좌표 */
  points: number[];
}

/** 실시간으로 보내는 선 조각 (30~50ms 단위로 묶은 좌표) */
export interface StrokeChunk {
  strokeId: string;
  author: Who;
  color: string;
  width: number;
  erase: boolean;
  /** 이번 조각에 새로 추가된 좌표 */
  points: number[];
  /** 선을 다 그었는지 */
  done: boolean;
}

// ---------- 채팅 ----------

export type MessageKind = 'text' | 'image' | 'drawing' | 'sticker';

export interface Message {
  id: string;
  author: Who;
  kind: MessageKind;
  text?: string;
  /** 사진 URI. 그림 메시지는 그림 이미지 URI도 함께 담음 */
  image?: string;
  /** 스티커 id */
  sticker?: string;
  drawingId?: string;
  createdAt: Timestamp;
  /** 상대가 읽은 시각 (내가 보낸 메시지 기준) */
  readAt: Timestamp | null;
  reactions: Partial<Record<Who, string>>;
}

export type SendMessageInput = Pick<Message, 'kind' | 'text' | 'image' | 'sticker' | 'drawingId'>;

// ---------- 오늘의 주제 ----------

export interface TopicSubmission {
  /** 이미지 URI. 상대 그림은 둘 다 제출하거나 마감이 지나기 전까지 null */
  image: string | null;
  submittedAt: Timestamp;
}

export interface Topic {
  date: DateKey;
  title: string;
  /** 제출 마감 (그날 자정) */
  deadline: Timestamp;
  mine: TopicSubmission | null;
  partner: TopicSubmission | null;
  /** 둘 다 제출해서 서로의 그림이 공개됐는지 */
  revealed: boolean;
}

export type TopicDayStatus = 'both' | 'mine' | 'partner' | 'none';

export interface TopicDay {
  date: DateKey;
  title: string;
  status: TopicDayStatus;
}

export interface TodayTopic {
  topic: Topic;
  /** 둘 다 완료한 연속 일수 (🔥) */
  streak: number;
  /** 오늘을 포함한 최근 7일 */
  week: TopicDay[];
}

// ---------- 기분 ----------

/** Figma 기분 얼굴 6종 (assets/images/moods) */
export type MoodId = 'good' | 'flutter' | 'calm' | 'tired' | 'sad' | 'angry';

export interface TodayMood {
  date: DateKey;
  mine: MoodId | null;
  partner: MoodId | null;
}

// ---------- 알림 ----------

export type NotifKind =
  'drawing' | 'chat' | 'topic' | 'drawingNow' | 'pet' | 'anniversary' | 'couple';

export interface Notif {
  id: string;
  kind: NotifKind;
  title: string;
  body: string;
  image?: string;
  /** 누르면 이동할 경로 */
  link: string;
  createdAt: Timestamp;
  read: boolean;
}

export interface NotificationSettings {
  enabled: Record<NotifKind, boolean>;
  /** 오늘의 주제 알림 시간 `HH:MM` */
  topicTime: string;
}

// ---------- 공통 ----------

export interface Page<T> {
  items: T[];
  /** 다음 페이지 커서. 없으면 끝 */
  nextCursor: string | null;
}

export type PresenceScreen = 'home' | 'canvas' | 'chat' | 'background';

export interface PresenceState {
  online: boolean;
  screen: PresenceScreen | null;
}
