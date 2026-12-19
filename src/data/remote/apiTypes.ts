/** 서버(Alcong-server) 응답 모양. 앱 타입(`@/types`)으로는 `mappers.ts`에서 바꿉니다 */

export type ApiProvider = 'KAKAO' | 'APPLE' | 'GOOGLE';
/** 서버가 아직 `NEED_PET`을 줄 수 있지만 앱은 이 값을 쓰지 않고 커플 정보로 단계를 정합니다 */
export type ApiOnboardingState = 'NEED_COUPLE' | 'NEED_COUPLE_INFO' | 'NEED_PET' | 'DONE';

export interface ApiUser {
  id: string;
  name: string;
  profileImageUrl: string | null;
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
  timezone: string;
  createdAt: string;
}

export interface ApiInviteCode {
  code: string;
  expiresAt: string;
}

/** 그림 파일 정보. 옛 채팅 그림 메시지가 서버에서 올 수 있어 이미지 주소만 읽음 */
export interface ApiDrawing {
  id: string;
  imageUrl: string;
}

export interface ApiPage<T> {
  items: T[];
  nextCursor: string | null;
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
  chat: boolean;
  anniversary: boolean;
  coupleEvents: boolean;
  // TODO(서버): 서버 #35는 `date`, `journal` 토글을 예고했다. 아직 확정 전이라 없으면 켜진 것으로 본다
  date?: boolean;
  dateSummary?: boolean;
  journal?: boolean;
}

export interface ApiPresign {
  key: string;
  uploadUrl: string;
}
