/** 서버(Alcong-server) 응답 모양. 앱 타입(`@/types`)으로는 `mappers.ts`에서 바꿉니다 */

export type ApiProvider = 'KAKAO' | 'APPLE' | 'GOOGLE';
export type ApiOnboardingState = 'NEED_COUPLE' | 'NEED_COUPLE_INFO' | 'NEED_PET' | 'DONE';

export interface ApiUser {
  id: string;
  name: string;
  profileImageUrl: string | null;
  topicAlarmTime: string;
  providers?: ApiProvider[];
}

export interface ApiLoginResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  user: ApiUser;
  onboardingState: ApiOnboardingState;
}

export interface ApiPartner {
  id: string;
  name: string;
  displayName: string;
  profileImageUrl: string | null;
}

export interface ApiCouple {
  id: string;
  partner: ApiPartner;
  nicknameForPartner: string | null;
  startedAt: string | null;
  photoUrl: string | null;
  streak: number;
  timezone: string;
  createdAt: string;
}

export interface ApiInviteCode {
  code: string;
  expiresAt: string;
}

export type ApiPetStage = 'EGG' | 'BABY' | 'ADULT';
export type ApiPetSpecies = 'ALKONG' | 'DALKONG' | 'KONGKONG';

export interface ApiPet {
  species: ApiPetSpecies | null;
  stage: ApiPetStage;
  name: string | null;
  level: number;
  exp: number;
  expPerLevel: number;
  hunger: number;
  affection: number;
  hatchedAt: string | null;
  today: {
    feeds: number;
    feedLimit: number;
    pets: number;
    petLimit: number;
    xpEarned: number;
    xpCap: number;
  };
}

export interface ApiRoomItem {
  id: string;
  name: string;
  unlockLevel: number;
  unlocked: boolean;
  placed: boolean;
}

export interface ApiRoom {
  items: ApiRoomItem[];
}

export type ApiDrawingKind = 'FREE' | 'TOPIC' | 'LOCKSCREEN' | 'CHAT';

export interface ApiDrawing {
  id: string;
  kind: ApiDrawingKind;
  authorId: string;
  imageUrl: string;
  width: number | null;
  height: number | null;
  createdAt: string;
}

export interface ApiPage<T> {
  items: T[];
  nextCursor: string | null;
}

export type ApiTopicStatus =
  'NOT_STARTED' | 'MINE_ONLY' | 'PARTNER_ONLY' | 'BOTH' | 'EXPIRED_ONE' | 'EXPIRED_NONE';

export type ApiDayStatus = 'BOTH' | 'ONE' | 'NONE';

export interface ApiTodayTopic {
  localDate: string;
  title: string;
  deadlineAt: string;
  status: ApiTopicStatus;
  myEntry: { submittedAt: string; drawing: ApiDrawing } | null;
  partner: { submitted: boolean; submittedAt: string | null };
  partnerDrawing: ApiDrawing | null;
}

export interface ApiWeek {
  days: { date: string; status: ApiDayStatus; isToday: boolean }[];
}

export interface ApiHistoryMonth {
  days: { date: string; status: ApiDayStatus; topicTitle: string }[];
}

export interface ApiHistoryDetail {
  localDate: string;
  title: string;
  status: ApiTopicStatus;
  entries: {
    userId: string;
    submitted: boolean;
    submittedAt: string | null;
    drawing: ApiDrawing | null;
  }[];
}

export type ApiMessageType = 'TEXT' | 'PHOTO' | 'DRAWING' | 'STICKER';

export interface ApiMessage {
  id: string;
  senderId: string;
  type: ApiMessageType;
  text: string | null;
  photoUrl: string | null;
  drawing: ApiDrawing | null;
  sticker: string | null;
  createdAt: string;
}

export interface ApiMessagePage extends ApiPage<ApiMessage> {
  myLastReadMessageId: string | null;
  partnerLastReadMessageId: string | null;
}

export type ApiMood = 'GOOD' | 'FLUTTER' | 'CALM' | 'TIRED' | 'SAD' | 'ANGRY';

export interface ApiNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  deeplink: string | null;
  read: boolean;
  createdAt: string;
}

export interface ApiNotificationPage extends ApiPage<ApiNotification> {
  unreadCount: number;
}

export interface ApiNotificationPrefs {
  drawing: boolean;
  chat: boolean;
  topic: boolean;
  partnerDrawing: boolean;
  pet: boolean;
  anniversary: boolean;
  coupleEvents: boolean;
}

export interface ApiStroke {
  id: string;
  authorId: string;
  color: string;
  width: number;
  /** [x, y, t] 목록 */
  points: [number, number, number][];
}

export interface ApiCanvasSession {
  id: string;
  strokes: ApiStroke[];
}

export interface ApiPresign {
  key: string;
  uploadUrl: string;
}
