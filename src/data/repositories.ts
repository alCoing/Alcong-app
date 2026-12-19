/**
 * Repository 인터페이스: 화면이 데이터를 얻는 유일한 계약입니다.
 * 지금은 목업 구현(`data/mock`)을 쓰고, 서버 연동 때 같은 인터페이스로 서버 구현(`data/remote`)을 만듭니다.
 * 규칙 판단(코드 검증 등)은 구현 쪽(서버)이 하고, 화면은 결과만 보여 줍니다.
 *
 * 로그인이나 커플 연결이 안 된 상태에서 커플 데이터를 읽으면 오류 대신 null 또는 빈 값을 돌려줍니다.
 */
import type {
  Couple,
  CoupleInfoInput,
  DateDetail,
  DateListItem,
  DatePhoto,
  DatePhotoInput,
  DateSession,
  EnterCodeResult,
  Invite,
  Message,
  MoodId,
  Notebook,
  NotebookPage,
  Notif,
  PageAttachment,
  PageAttachmentInput,
  PagePlacement,
  NotificationSettings,
  Page,
  Provider,
  SendMessageInput,
  Session,
  TodayMood,
  TrackPoint,
  User,
  YearMonth,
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

/** 위치 포인트를 올릴 때 쓰는 값. 기록한 사람은 서버가 로그인 정보로 정합니다 */
export type UploadPoint = Omit<TrackPoint, 'author'>;

/**
 * 데이트 기록 (서버 Alcong-server #24~#35 순서). 커플이 없으면 읽기는 null/빈 값, 쓰기는 오류입니다.
 */
export interface DateRepository {
  /** 진행 중인 데이트. 없으면 null */
  getActive(): Promise<DateSession | null>;
  /** 시작. 상대가 이미 시작했거나 내가 이미 시작했으면 새로 만들지 않고 그 세션을 돌려줌 */
  start(): Promise<DateSession>;
  /** 종료 (둘 중 누구나). 이미 끝났으면 그대로 돌려줌 */
  end(id: string): Promise<DateSession>;
  /** 위치 포인트 배치 업로드. clientPointId가 같은 건 무시하고 새로 저장된 개수를 돌려줌. 끝난 세션은 오류 */
  uploadPoints(id: string, points: UploadPoint[]): Promise<{ saved: number }>;
  /** 요약, 경로, 머문 곳, 사진 */
  getDetail(id: string): Promise<DateDetail>;
  /** 월별 목록 (최신순). 월 경계는 기기 시간대 기준 */
  listMonth(yyyyMM: YearMonth): Promise<DateListItem[]>;
  /** 최근 데이트 (최신순) */
  listRecent(limit: number): Promise<DateListItem[]>;
  /** 경로·사진과 함께 삭제 (둘 중 누구나) */
  remove(id: string): Promise<void>;
  /** 사진 등록. clientId가 같은 사진은 이미 있는 것을 돌려줌. 위치가 없으면 경로로 추정 */
  addPhotos(id: string, photos: DatePhotoInput[]): Promise<DatePhoto[]>;
  getPhotos(id: string): Promise<DatePhoto[]>;
}

/**
 * 월간 수첩 '우리들의 만남' (서버 Alcong-server #33 `journal`). 데이트 1개당 1페이지.
 * 커플이 없으면 읽기는 빈 값, 쓰기는 오류입니다.
 */
export interface NotebookRepository {
  /** 페이지가 있는 달 (최신순) */
  listMonths(): Promise<YearMonth[]>;
  /** 한 달 수첩. 페이지가 없는 달도 표지는 돌려줌 */
  getMonth(yyyyMM: YearMonth): Promise<Notebook>;
  getPage(id: string): Promise<NotebookPage>;
  /** 끝난 데이트의 페이지. 없으면 머문 곳·사진으로 초안을 만들고, 있으면 그대로 돌려줌 */
  ensureDraftFromDate(dateId: string): Promise<NotebookPage>;
  /** 내 한마디 저장. 빈 글은 지움. 글자 수 제한을 넘으면 잘라 저장 */
  saveNote(pageId: string, text: string): Promise<NotebookPage>;
  /** 페이지에 쓸 사진과 순서. 그 데이트의 사진만, 최대 개수까지 */
  savePagePhotos(pageId: string, photoIds: string[]): Promise<NotebookPage>;
  /** 손그림 첨부 등록 (서버 #34). 페이지에 보이려면 `savePlacements`로 배치해야 함 */
  addAttachment(pageId: string, input: PageAttachmentInput): Promise<PageAttachment>;
  /** 첨부 삭제. 그 첨부를 쓰는 배치도 함께 지움 */
  removeAttachment(pageId: string, attachmentId: string): Promise<NotebookPage>;
  /** 꾸밈 배치 통째로 저장 (스티커·손그림). 모르는 스티커·없는 첨부는 버리고 값은 한계 안으로 맞춰 저장 */
  savePlacements(pageId: string, placements: PagePlacement[]): Promise<NotebookPage>;
}

export interface Repositories {
  auth: AuthRepository;
  couple: CoupleRepository;
  chat: ChatRepository;
  mood: MoodRepository;
  notification: NotificationRepository;
  profile: ProfileRepository;
  date: DateRepository;
  notebook: NotebookRepository;
}
