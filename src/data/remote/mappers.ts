/** 서버 응답 ↔ 앱 타입 변환. 순수 함수만 둡니다 (테스트 가능) */
import { deeplinkToPath, NOTIF_TYPE_TO_KIND } from '@/features/push/mapping';
import type {
  Couple,
  EnterCodeError,
  Invite,
  Message,
  MessageKind,
  MoodId,
  Notif,
  NotifKind,
  NotificationSettings,
  Provider,
  User,
  Who,
} from '@/types';

import type {
  ApiCouple,
  ApiInviteCode,
  ApiMessage,
  ApiMessageType,
  ApiMood,
  ApiNotification,
  ApiNotificationPrefs,
  ApiProvider,
  ApiUser,
} from './apiTypes';
import { ApiError } from './errors';

export const ms = (iso: string): number => Date.parse(iso);

export function whoIs(userId: string, myId: string | null): Who {
  return userId === myId ? 'me' : 'partner';
}

// ---------- 사용자 · 커플 ----------

export function toProvider(providers: ApiProvider[] | undefined): Provider {
  return (providers?.[0]?.toLowerCase() as Provider | undefined) ?? 'kakao';
}

export function toUser(u: ApiUser): User {
  return { id: u.id, name: u.name, provider: toProvider(u.providers), photo: u.profileImageUrl };
}

export function toCouple(c: ApiCouple): Couple {
  return {
    id: c.id,
    connectedAt: ms(c.createdAt),
    startedAt: c.startedAt,
    partnerNickname: c.nicknameForPartner,
    partner: { id: c.partner.id, name: c.partner.name, photo: c.partner.profileImageUrl },
    photo: c.photoUrl,
    // 사귄 날짜를 넣으면 커플 정보 입력 완료 (애칭은 선택)
    setupDone: c.startedAt !== null,
  };
}

export function toInvite(i: ApiInviteCode): Invite {
  return { code: i.code, expiresAt: ms(i.expiresAt) };
}

/** 서버 코드 오류 → 앱의 초대 코드 오류. 코드 입력 오류가 아니면 null */
export function toEnterCodeError(e: ApiError): EnterCodeError | null {
  switch (e.code) {
    // 이미 연결에 쓰인 코드는 서버가 없는 코드와 같게 돌려줌
    case 'CODE_NOT_FOUND':
      return 'invalid';
    case 'CODE_EXPIRED':
      return 'expired';
    case 'CODE_OWN':
      return 'self';
    case 'INVITE_LOCKED':
      return 'locked';
    default:
      return null;
  }
}

// ---------- 채팅 ----------

const STICKER_TO_API: Record<string, string> = {
  love: 'LOVE_YOU',
  miss: 'MISS_YOU',
  hug: 'HUG',
  meal: 'ATE_YET',
  sleep: 'GOOD_NIGHT',
  sorry: 'SORRY',
  hooray: 'HOORAY',
  poke: 'POKE',
};
const STICKER_FROM_API = Object.fromEntries(
  Object.entries(STICKER_TO_API).map(([app, api]) => [api, app]),
);

export const toApiSticker = (id: string): string => STICKER_TO_API[id] ?? id;
export const fromApiSticker = (code: string): string => STICKER_FROM_API[code] ?? code;

const MESSAGE_KIND: Partial<Record<string, MessageKind>> = {
  TEXT: 'text',
  PHOTO: 'image',
  // 새 기획에서 빠진 그림 메시지. 옛 메시지가 와도 그림 이미지로만 보여 줌
  DRAWING: 'image',
  STICKER: 'sticker',
};

const API_MESSAGE_TYPE: Record<MessageKind, ApiMessageType> = {
  text: 'TEXT',
  image: 'PHOTO',
  sticker: 'STICKER',
};

export const toApiMessageType = (kind: MessageKind): ApiMessageType => API_MESSAGE_TYPE[kind];

/**
 * `readUntil`: 상대가 읽은 마지막 메시지의 시각. 이 시각 이하의 내 메시지는 읽음.
 * 상대가 아직 아무것도 안 읽었으면 null.
 */
export function toMessage(m: ApiMessage, myId: string | null, readUntil: number | null): Message {
  const createdAt = ms(m.createdAt);
  const mine = m.senderId === myId;
  const message: Message = {
    id: m.id,
    author: mine ? 'me' : 'partner',
    // 모르는 메시지 종류는 글로 보여 줌 (앱이 모르는 새 종류가 와도 죽지 않게)
    kind: MESSAGE_KIND[m.type] ?? 'text',
    createdAt,
    readAt: mine && readUntil !== null && createdAt <= readUntil ? readUntil : null,
    reactions: {},
  };
  if (m.text !== null) message.text = m.text;
  if (m.sticker) message.sticker = fromApiSticker(m.sticker);
  const image = m.drawing?.imageUrl ?? m.photoUrl;
  if (image) message.image = image;
  return message;
}

// ---------- 기분 ----------

export const toMood = (m: ApiMood | null): MoodId | null =>
  m ? (m.toLowerCase() as MoodId) : null;
export const toApiMood = (m: MoodId): ApiMood => m.toUpperCase() as ApiMood;

// ---------- 알림 ----------

const NOTIF_KIND = NOTIF_TYPE_TO_KIND;

/** 앱이 아는 서버 알림 종류인지 (옛 주제·펫·그림 알림은 모름) */
export const isKnownNotifType = (type: string): boolean => type in NOTIF_KIND;

/** 서버 알림 종류(`CHAT_MESSAGE` 등)를 앱의 알림 종류로 바꿈. 앱이 모르는 종류(옛 주제·펫·그림 등)는 일반 알림(`couple`)으로 */
export const toNotifKind = (type: string): NotifKind => NOTIF_KIND[type] ?? 'couple';

/**
 * 서버 딥링크는 앱 경로와 달라서 `deeplinkToPath`로 바꾸고, 못 바꾸면 종류로 앱 화면을 정함
 * (`notificationHref`가 빈 경로를 종류별 화면으로 보냄).
 * 모르는 종류는 홈으로 보냄.
 */
export function toNotif(n: ApiNotification): Notif {
  return {
    id: n.id,
    kind: toNotifKind(n.type),
    title: n.title,
    body: n.body,
    link: isKnownNotifType(n.type) ? (deeplinkToPath(n.deeplink) ?? '') : '/',
    createdAt: ms(n.createdAt),
    read: n.read,
  };
}

/** 앱 종류 → 서버 설정 키. 서버가 모르는 키는 무시하고, 서버 응답에 없는 키는 켜진 것으로 본다 */
const PREF_KEY: Record<NotifKind, keyof ApiNotificationPrefs> = {
  chat: 'chat',
  anniversary: 'anniversary',
  couple: 'coupleEvents',
  dateStart: 'date',
  dateSummary: 'dateSummary',
  notebook: 'journal',
};

export function toSettings(prefs: ApiNotificationPrefs): NotificationSettings {
  const enabled = {} as Record<NotifKind, boolean>;
  for (const kind of Object.keys(PREF_KEY) as NotifKind[])
    enabled[kind] = prefs[PREF_KEY[kind]] ?? true;
  // 서버가 요약 토글을 따로 두지 않으면 데이트 토글을 따른다
  if (prefs.dateSummary === undefined) enabled.dateSummary = enabled.dateStart;
  return { enabled };
}

export function toApiPrefs(enabled: Partial<Record<NotifKind, boolean>>) {
  const out: Partial<ApiNotificationPrefs> = {};
  for (const kind of Object.keys(enabled) as NotifKind[]) {
    const value = enabled[kind];
    if (value !== undefined && PREF_KEY[kind]) out[PREF_KEY[kind]] = value;
  }
  return out;
}
