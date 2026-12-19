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

// ---------- 채팅 ----------

export type MessageKind = 'text' | 'image' | 'sticker';

export interface Message {
  id: string;
  author: Who;
  kind: MessageKind;
  text?: string;
  /** 사진 URI */
  image?: string;
  /** 스티커 id */
  sticker?: string;
  createdAt: Timestamp;
  /** 상대가 읽은 시각 (내가 보낸 메시지 기준) */
  readAt: Timestamp | null;
  reactions: Partial<Record<Who, string>>;
}

export type SendMessageInput = Pick<Message, 'kind' | 'text' | 'image' | 'sticker'>;

// ---------- 기분 ----------

/** Figma 기분 얼굴 6종 (assets/images/moods) */
export type MoodId = 'good' | 'flutter' | 'calm' | 'tired' | 'sad' | 'angry';

export interface TodayMood {
  date: DateKey;
  mine: MoodId | null;
  partner: MoodId | null;
}

// ---------- 알림 ----------

/** couple: 커플 연결·해제 같은 일반 소식(앱이 모르는 옛 종류도 여기로). dateStart: 상대가 데이트 시작, dateSummary: 요약 완료, notebook: 수첩 작성 */
export type NotifKind =
  'chat' | 'anniversary' | 'couple' | 'dateStart' | 'dateSummary' | 'notebook';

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
}

// ---------- 공통 ----------

export interface Page<T> {
  items: T[];
  /** 다음 페이지 커서. 없으면 끝 */
  nextCursor: string | null;
}

export type PresenceScreen = 'home' | 'chat' | 'background';

export interface PresenceState {
  online: boolean;
  screen: PresenceScreen | null;
}

export * from './date';
export * from './notebook';
