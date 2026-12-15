/** 서버 응답 ↔ 앱 타입 변환. 순수 함수만 둡니다 (테스트 가능) */
import type {
  CareResult,
  Couple,
  Drawing,
  EnterCodeError,
  Invite,
  Message,
  MessageKind,
  MoodId,
  Notif,
  NotifKind,
  NotificationSettings,
  Pet,
  PetSpecies,
  PetStage,
  Provider,
  RoomItem,
  Stroke,
  Topic,
  TopicDayStatus,
  User,
  Who,
} from '@/types';

import type {
  ApiCouple,
  ApiDayStatus,
  ApiDrawing,
  ApiInviteCode,
  ApiMessage,
  ApiMessageType,
  ApiMood,
  ApiNotification,
  ApiNotificationPrefs,
  ApiPet,
  ApiProvider,
  ApiRoomItem,
  ApiStroke,
  ApiTodayTopic,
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

// ---------- 펫 ----------

const SPECIES: Record<NonNullable<ApiPet['species']>, PetSpecies> = {
  ALKONG: 'alcong',
  DALKONG: 'dalcong',
  KONGKONG: 'kongkong',
};

export function toPet(p: ApiPet): Pet {
  return {
    name: p.name,
    hatched: p.stage !== 'EGG',
    species: p.species ? SPECIES[p.species] : null,
    stage: p.stage.toLowerCase() as PetStage,
    hunger: p.hunger,
    affection: p.affection,
    level: p.level,
    exp: p.exp,
    expToNext: p.expPerLevel,
    careLeft: {
      feed: Math.max(0, p.today.feedLimit - p.today.feeds),
      pat: Math.max(0, p.today.petLimit - p.today.pets),
    },
  };
}

export function toCareError(e: ApiError): Extract<CareResult, { ok: false }>['error'] | null {
  if (e.code === 'DAILY_LIMIT_REACHED') return 'limit';
  if (e.code === 'PET_NOT_HATCHED') return 'notHatched';
  return null;
}

export function toRoomItem(i: ApiRoomItem): RoomItem {
  return {
    id: i.id,
    name: i.name,
    how: `Lv.${i.unlockLevel}`,
    unlocked: i.unlocked,
    placed: i.placed,
  };
}

// ---------- 그림 ----------

export function toDrawing(d: ApiDrawing, myId: string | null): Drawing {
  return {
    id: d.id,
    author: whoIs(d.authorId, myId),
    image: d.imageUrl,
    createdAt: ms(d.createdAt),
    source: d.kind === 'TOPIC' ? 'topic' : 'canvas',
  };
}

/** 지우개 선은 색 자리에 이 값을 담아 보냄 (서버 스트로크에 지우개 표시가 없음) */
export const ERASE_COLOR = 'erase';

/** 앱의 평평한 좌표 `[x0, y0, x1, y1, ...]` → 서버 `[[x, y, t], ...]`. t는 점 하나에 16ms로 어림 */
export function toApiPoints(flat: readonly number[], startT = 0): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) {
    out.push([flat[i], flat[i + 1], startT + (i / 2) * 16]);
  }
  return out;
}

export function fromApiPoints(points: readonly (readonly number[])[]): number[] {
  const out: number[] = [];
  for (const p of points) out.push(p[0], p[1]);
  return out;
}

export function toStroke(s: ApiStroke, myId: string | null): Stroke {
  return {
    id: s.id,
    author: whoIs(s.authorId, myId),
    color: s.color === ERASE_COLOR ? '#FFFFFF' : s.color,
    width: s.width,
    erase: s.color === ERASE_COLOR,
    points: fromApiPoints(s.points),
  };
}

// ---------- 오늘의 주제 ----------

/** 둘 다 제출했거나 마감 뒤라서 상대 그림이 열린 상태 */
export function toTopic(t: ApiTodayTopic): Topic {
  return {
    date: t.localDate,
    title: t.title,
    deadline: ms(t.deadlineAt),
    mine: t.myEntry
      ? { image: t.myEntry.drawing.imageUrl, submittedAt: ms(t.myEntry.submittedAt) }
      : null,
    partner: t.partner.submitted
      ? {
          image: t.partnerDrawing?.imageUrl ?? null,
          submittedAt: t.partner.submittedAt ? ms(t.partner.submittedAt) : 0,
        }
      : null,
    revealed: t.status === 'BOTH',
  };
}

/** 서버 `ONE`은 누가 그렸는지 몰라서, 내가 그렸는지 알려 줘야 함 */
export function toDayStatus(status: ApiDayStatus, mineSubmitted: boolean | null): TopicDayStatus {
  if (status === 'BOTH') return 'both';
  if (status === 'NONE') return 'none';
  return mineSubmitted === false ? 'partner' : 'mine';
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

const MESSAGE_KIND: Record<ApiMessageType, MessageKind> = {
  TEXT: 'text',
  PHOTO: 'image',
  DRAWING: 'drawing',
  STICKER: 'sticker',
};

export const toApiMessageType = (kind: MessageKind): ApiMessageType =>
  (Object.keys(MESSAGE_KIND) as ApiMessageType[]).find((k) => MESSAGE_KIND[k] === kind)!;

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
    kind: MESSAGE_KIND[m.type],
    createdAt,
    readAt: mine && readUntil !== null && createdAt <= readUntil ? readUntil : null,
    reactions: {},
  };
  if (m.text !== null) message.text = m.text;
  if (m.sticker) message.sticker = fromApiSticker(m.sticker);
  if (m.drawing) {
    message.drawingId = m.drawing.id;
    message.image = m.drawing.imageUrl;
  } else if (m.photoUrl) {
    message.image = m.photoUrl;
  }
  return message;
}

// ---------- 기분 ----------

export const toMood = (m: ApiMood | null): MoodId | null =>
  m ? (m.toLowerCase() as MoodId) : null;
export const toApiMood = (m: MoodId): ApiMood => m.toUpperCase() as ApiMood;

// ---------- 알림 ----------

const NOTIF_KIND: Record<string, NotifKind> = {
  DRAWING_RECEIVED: 'drawing',
  LOCKSCREEN_RECEIVED: 'drawing',
  CHAT_MESSAGE: 'chat',
  TOPIC_ARRIVED: 'topic',
  TOPIC_PARTNER_SUBMITTED: 'topic',
  TOPIC_DEADLINE_SOON: 'topic',
  TOPIC_REVEALED: 'topic',
  PARTNER_DRAWING: 'drawingNow',
  PET_HUNGRY: 'pet',
  ANNIVERSARY: 'anniversary',
  COUPLE_CONNECTED: 'couple',
  COUPLE_DISCONNECTED: 'couple',
  PARTNER_DELETED: 'couple',
};

/** 서버 알림 종류(`CHAT_MESSAGE` 등)를 앱의 알림 종류로 바꿈. 모르는 종류는 `couple` */
export const toNotifKind = (type: string): NotifKind => NOTIF_KIND[type] ?? 'couple';

/** 서버 딥링크(`alcong://topics/today`)는 앱 경로와 달라서, 종류로 앱 화면을 정함 (`notificationHref`가 빈 경로를 종류별 화면으로 보냄) */
export function toNotif(n: ApiNotification): Notif {
  return {
    id: n.id,
    kind: toNotifKind(n.type),
    title: n.title,
    body: n.body,
    link: '',
    createdAt: ms(n.createdAt),
    read: n.read,
  };
}

const PREF_KEY: Record<NotifKind, keyof ApiNotificationPrefs> = {
  drawing: 'drawing',
  chat: 'chat',
  topic: 'topic',
  drawingNow: 'partnerDrawing',
  pet: 'pet',
  anniversary: 'anniversary',
  couple: 'coupleEvents',
};

export function toSettings(prefs: ApiNotificationPrefs, topicTime: string): NotificationSettings {
  const enabled = {} as Record<NotifKind, boolean>;
  for (const kind of Object.keys(PREF_KEY) as NotifKind[]) enabled[kind] = prefs[PREF_KEY[kind]];
  return { enabled, topicTime };
}

export function toApiPrefs(enabled: Partial<Record<NotifKind, boolean>>) {
  const out: Partial<ApiNotificationPrefs> = {};
  for (const kind of Object.keys(enabled) as NotifKind[]) {
    const value = enabled[kind];
    if (value !== undefined) out[PREF_KEY[kind]] = value;
  }
  return out;
}
