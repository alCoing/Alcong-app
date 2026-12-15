/**
 * Repository 인터페이스: 화면이 데이터를 얻는 유일한 계약입니다.
 * 지금은 목업 구현(`data/mock`)을 쓰고, 서버 연동 때 같은 인터페이스로 서버 구현(`data/remote`)을 만듭니다.
 * 규칙 판단(배고픔, 경험치, 주제 공개, 코드 검증)은 구현 쪽(서버)이 하고, 화면은 결과만 보여 줍니다.
 *
 * 로그인이나 커플 연결이 안 된 상태에서 커플 데이터를 읽으면 오류 대신 null 또는 빈 값을 돌려줍니다.
 */
import type {
  CareResult,
  Couple,
  CoupleInfoInput,
  DateKey,
  Drawing,
  EnterCodeResult,
  ExpToday,
  Invite,
  Message,
  MoodId,
  Notif,
  NotificationSettings,
  Page,
  Pet,
  Provider,
  RoomItem,
  SendMessageInput,
  Session,
  Stroke,
  TodayMood,
  TodayTopic,
  Topic,
  TopicDay,
  Timestamp,
  User,
  Who,
} from '@/types';

export interface AuthRepository {
  signIn(provider: Provider): Promise<Session>;
  /** 저장된 세션. 없으면 null */
  restoreSession(): Promise<Session | null>;
  signOut(): Promise<void>;
  /** 계정 삭제. 커플 연결도 자동으로 해제됨 */
  deleteAccount(): Promise<void>;
  /** 이 기기의 푸시 토큰을 서버에 등록 (바뀌면 다시 등록). 목업은 할 일 없음 */
  registerPushToken(token: string): Promise<void>;
}

export interface CoupleRepository {
  getMyCouple(): Promise<Couple | null>;
  /** 내 초대 코드. 유효한 코드가 있으면 그대로, 없으면 새로 만듦 */
  createInvite(): Promise<Invite>;
  enterCode(code: string): Promise<EnterCodeResult>;
  updateInfo(input: CoupleInfoInput): Promise<Couple>;
  disconnect(): Promise<void>;
}

export interface PetRepository {
  getPet(): Promise<Pet | null>;
  /** 알 부화. 종류는 서버가 정해서 둘에게 같은 값을 줌 */
  hatch(): Promise<Pet>;
  name(name: string): Promise<Pet>;
  feed(): Promise<CareResult>;
  pat(): Promise<CareResult>;
  getExpToday(): Promise<ExpToday>;
  getRoomItems(): Promise<RoomItem[]>;
  toggleRoomItem(id: string): Promise<RoomItem[]>;
}

export interface TopicRepository {
  /** 오늘의 주제. 커플이 없으면 null */
  getToday(): Promise<TodayTopic | null>;
  /** 오늘의 주제 제출 (제출 뒤 수정 불가) */
  submit(image: string): Promise<Topic>;
  /** `YYYY-MM` 한 달 기록 */
  getMonth(yyyyMM: string): Promise<TopicDay[]>;
  getByDate(date: DateKey): Promise<Topic | null>;
  /**
   * 아직 안 그린 상대를 콕 찌르기 (상대에게 알림). 너무 자주 못 보냄
   * @returns 보냈으면 ok, 너무 일찍이면 다시 보낼 수 있는 시각
   */
  poke(): Promise<{ ok: true } | { ok: false; retryAt: Timestamp }>;
}

export interface DrawingRepository {
  /** 최신순. author를 빼면 전체 */
  list(params: { author?: Who; cursor?: string | null }): Promise<Page<Drawing>>;
  send(image: string): Promise<Drawing>;
  getStrokes(canvasId: string): Promise<Stroke[]>;
  saveStroke(canvasId: string, stroke: Stroke): Promise<void>;
  /** 내 선 지우기 (되돌리기) */
  removeStroke(canvasId: string, strokeId: string): Promise<void>;
  clearStrokes(canvasId: string): Promise<void>;
}

export interface ChatRepository {
  /** 최신순 */
  list(params: { cursor?: string | null }): Promise<Page<Message>>;
  send(input: SendMessageInput): Promise<Message>;
  /** 상대 메시지를 모두 읽음으로 */
  markRead(): Promise<void>;
  /** 내 반응 달기. null이면 지움 */
  react(messageId: string, emoji: string | null): Promise<Message>;
}

export interface MoodRepository {
  getToday(): Promise<TodayMood | null>;
  set(mood: MoodId): Promise<TodayMood>;
}

export interface NotificationRepository {
  /** 최신순 */
  list(): Promise<Notif[]>;
  markAllRead(): Promise<void>;
  getSettings(): Promise<NotificationSettings>;
  updateSettings(patch: Partial<NotificationSettings>): Promise<NotificationSettings>;
}

export interface ProfileRepository {
  getMe(): Promise<User | null>;
  updateName(name: string): Promise<User>;
  updatePhoto(uri: string | null): Promise<User>;
  updateCouplePhoto(uri: string | null): Promise<Couple>;
}

export interface Repositories {
  auth: AuthRepository;
  couple: CoupleRepository;
  pet: PetRepository;
  topic: TopicRepository;
  drawing: DrawingRepository;
  chat: ChatRepository;
  mood: MoodRepository;
  notification: NotificationRepository;
  profile: ProfileRepository;
}
