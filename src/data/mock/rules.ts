/**
 * 서버 규칙 흉내 (목업 전용).
 * 실제로는 서버가 판단하는 규칙입니다. 화면과 훅에서는 이 파일을 쓰지 말고 Repository 결과만 쓰세요.
 * 수치는 웹 목업 `lib/pet.ts`, `lib/invite.ts`, `lib/topics.ts`에서 가져왔습니다.
 */
import { HOUR, MINUTE, now } from '@/lib/clock';
import { addDays, dateKey, daysBetween, nextMidnight, parseDateKey } from '@/lib/date';
import { dPlus, todayAnniversary } from '@/lib/dday';
import { CODE_CHARS, CODE_LENGTH } from '@/lib/inviteCode';
import { josa } from '@/lib/text';
import type {
  DateKey,
  Notif,
  NotifKind,
  Pet,
  PetSpecies,
  PetStage,
  RoomItem,
  Timestamp,
  Topic,
  TopicDay,
  Who,
} from '@/types';

import { freshExpDay, newPet, type MockDb, type MockPet, type MockTopicEntry } from './db';
import { uid } from './id';

// ---------- 펫 ----------

export const HUNGER_PER_HOUR = 4;
export const FEED_AMOUNT = 25;
export const FEED_LIMIT = 3;
export const PAT_AMOUNT = 8;
export const PAT_LIMIT = 5;
export const EXP_PER_LEVEL = 100;
export const ADULT_LEVEL = 5;
export const DAILY_EXP_CAP = 150;
/** 이 배고픔을 넘으면 알림 */
export const HUNGRY_ALERT = 80;

export const EXP = {
  /** 오늘의 주제 둘 다 완료 */
  topicBoth: 30,
  /** 연속 일수 하루당 보너스 */
  streakPerDay: 5,
  streakMaxBonus: 35,
  drawing: 10,
  chat: 2,
  /** 채팅 경험치는 하루 이 횟수까지 */
  chatDailyCount: 5,
  /** 밥 주기, 쓰다듬기 */
  care: 5,
  /** 둘 다 같은 날 활동 (하루 한 번) */
  bothActive: 10,
} as const;

export const SPECIES: PetSpecies[] = ['alcong', 'dalcong', 'kongkong'];

/** 배고픔은 마지막 갱신 시각부터 시간에 따라 늘어남 */
export function currentHunger(pet: MockPet, ts: Timestamp = now()): number {
  const hours = Math.max(0, ts - pet.lastUpdated) / HOUR;
  return Math.min(100, Math.round(pet.hunger + hours * HUNGER_PER_HOUR));
}

export function levelOf(totalExp: number): number {
  return Math.floor(totalExp / EXP_PER_LEVEL) + 1;
}

export function stageOf(pet: MockPet): PetStage {
  if (!pet.hatched) return 'egg';
  return levelOf(pet.exp) >= ADULT_LEVEL ? 'adult' : 'baby';
}

/** 날짜가 바뀌었으면 돌보기 횟수를 새로 셈 */
export function careToday(pet: MockPet, ts: Timestamp = now()): MockPet['care'] {
  const today = dateKey(ts);
  return pet.care.date === today ? pet.care : { date: today, feed: 0, pat: 0 };
}

export function toPet(pet: MockPet, ts: Timestamp = now()): Pet {
  const care = careToday(pet, ts);
  return {
    name: pet.name,
    hatched: pet.hatched,
    species: pet.species,
    stage: stageOf(pet),
    hunger: currentHunger(pet, ts),
    affection: pet.affection,
    level: levelOf(pet.exp),
    exp: pet.exp % EXP_PER_LEVEL,
    expToNext: EXP_PER_LEVEL,
    careLeft: { feed: FEED_LIMIT - care.feed, pat: PAT_LIMIT - care.pat },
  };
}

/**
 * 경험치 주기. 둘 다 같은 날 활동하면 보너스, 하루 상한을 넘으면 잘림.
 * @returns 실제로 준 경험치
 */
export function gainExp(
  db: MockDb,
  amount: number,
  who: Who = 'me',
  ts: Timestamp = now(),
): number {
  const day = db.exp.date === dateKey(ts) ? db.exp : freshExpDay(ts);
  day.active[who] = true;
  let total = amount;
  if (!day.bothBonus && day.active.me && day.active.partner) {
    total += EXP.bothActive;
    day.bothBonus = true;
  }
  const given = Math.min(Math.max(0, DAILY_EXP_CAP - day.gained), total);
  day.gained += given;
  db.exp = day;
  db.pet.exp += given;
  return given;
}

/** 채팅 경험치 (하루 횟수 제한) */
export function gainChatExp(db: MockDb, who: Who, ts: Timestamp = now()): number {
  if (who === 'partner') return gainExp(db, EXP.chat, who, ts);
  const day = db.exp.date === dateKey(ts) ? db.exp : freshExpDay(ts);
  db.exp = day;
  if (day.chatCount >= EXP.chatDailyCount) return 0;
  day.chatCount += 1;
  return gainExp(db, EXP.chat, who, ts);
}

// ---------- 펫 방 ----------

const ROOM_ITEMS: {
  id: string;
  name: string;
  how: string;
  unlocked: (lv: number, d: number) => boolean;
}[] = [
  { id: 'rug', name: '동그란 러그', how: '기본', unlocked: () => true },
  { id: 'lamp', name: '버섯 조명', how: 'Lv.2', unlocked: (lv) => lv >= 2 },
  { id: 'sofa', name: '작은 소파', how: 'Lv.3', unlocked: (lv) => lv >= 3 },
  { id: 'window', name: '창문', how: 'Lv.4', unlocked: (lv) => lv >= 4 },
  { id: 'garland', name: '하트 가랜드', how: '100일 보상', unlocked: (_, d) => d >= 100 },
];

export function roomItemsOf(db: MockDb, ts: Timestamp = now()): RoomItem[] {
  const level = levelOf(db.pet.exp);
  const days = db.couple?.startedAt ? dPlus(db.couple.startedAt, ts) : 0;
  return ROOM_ITEMS.map((item) => ({
    id: item.id,
    name: item.name,
    how: item.how,
    unlocked: item.unlocked(level, days),
    placed: db.roomItems.includes(item.id),
  }));
}

// ---------- 초대 코드 ----------

export const CODE_TTL_MS = 24 * HOUR;
export const MAX_FAILS = 5;
export const LOCK_MS = MINUTE;

/** 목업 서버에 등록된 상대 코드 */
export const MOCK_CODES: Record<string, 'valid' | 'expired' | 'used'> = {
  K7M2QP: 'valid',
  XPRD24: 'expired',
  USED88: 'used',
};

export function generateCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

// ---------- 오늘의 주제 ----------

/** 오늘의 주제 목록 (실제로는 서버 DB에서 관리) */
export const TOPICS: string[] = [
  '오늘 먹은 것',
  '비 오는 날',
  '지금 내 기분',
  '우리가 처음 만난 곳',
  '가장 좋아하는 간식',
  '서로의 얼굴',
  '오늘 본 하늘',
  '같이 가고 싶은 여행지',
  '어릴 때 꿈',
  '내 방 창밖 풍경',
  '최애 동물',
  '우리 펫이 좋아할 장난감',
  '오늘 입은 옷',
  '겨울 하면 떠오르는 것',
  '상대의 습관',
  '주말에 하고 싶은 것',
  '요즘 빠진 노래',
  '내 책상 위',
  '꿈에 나온 장면',
  '세상에서 제일 맛있는 라면',
  '데이트 코스',
  '상대에게 주고 싶은 선물',
  '바다',
  '지금 들고 있는 물건',
  '내가 닮은 동물',
  '10년 뒤 우리',
  '오늘의 날씨',
  '좋아하는 계절',
  '미래의 우리 집',
  '내 최애 컵',
];

/** 커플마다 섞인 순서로 주제를 냄 (한 바퀴 돌기 전에는 겹치지 않음) */
export function topicForDay(coupleId: string, dayIndex: number): string {
  const order = shuffled(TOPICS.length, hash(coupleId));
  const n = TOPICS.length;
  return TOPICS[order[((dayIndex % n) + n) % n]];
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffled(n: number, seed: number): number[] {
  const arr = Array.from({ length: n }, (_, i) => i);
  let s = seed || 1;
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function topicTitleOn(db: MockDb, date: DateKey): string {
  const couple = db.couple!;
  return topicForDay(couple.id, daysBetween(dateKey(couple.connectedAt), date));
}

/** 오늘 주제가 없으면 만듦. 커플이 없으면 null */
export function ensureTopic(db: MockDb, ts: Timestamp = now()): MockTopicEntry | null {
  if (!db.couple) return null;
  const today = dateKey(ts);
  db.topics[today] ??= { date: today, title: topicTitleOn(db, today), rewarded: false };
  return db.topics[today];
}

const isDone = (e?: MockTopicEntry) => !!(e?.mine && e?.partner);

/** 둘 다 완료한 연속 일수. 오늘을 아직 안 끝냈으면 어제까지로 셈 */
export function streakOf(topics: Record<DateKey, MockTopicEntry>, ts: Timestamp = now()): number {
  let day = dateKey(ts);
  if (!isDone(topics[day])) day = addDays(day, -1);
  let n = 0;
  while (isDone(topics[day])) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function toTopic(entry: MockTopicEntry): Topic {
  const revealed = isDone(entry);
  const deadline = nextMidnight(parseDateKey(entry.date).getTime());
  // 마감이 지나면 한 명만 냈어도 낸 그림은 기록에 남음
  const visible = revealed || now() >= deadline;
  return {
    date: entry.date,
    title: entry.title,
    deadline,
    mine: entry.mine ? { image: entry.mine.image, submittedAt: entry.mine.at } : null,
    // 공개 전에는 상대 그림을 내려주지 않음 (서버와 같은 방식)
    partner: entry.partner
      ? { image: visible ? entry.partner.image : null, submittedAt: entry.partner.at }
      : null,
    revealed,
  };
}

export function toTopicDay(entry: MockTopicEntry): TopicDay {
  const status = isDone(entry) ? 'both' : entry.mine ? 'mine' : entry.partner ? 'partner' : 'none';
  return { date: entry.date, title: entry.title, status };
}

/**
 * 둘 다 제출했으면 보상 (경험치 + 연속 보너스), 그림 기록에 남기고 알림.
 * @returns 이번에 공개됐는지
 */
export function rewardIfBoth(db: MockDb, date: DateKey, ts: Timestamp = now()): boolean {
  const entry = db.topics[date];
  if (!entry || entry.rewarded || !entry.mine || !entry.partner) return false;
  entry.rewarded = true;
  const streak = streakOf(db.topics, ts);
  const bonus = Math.min(EXP.streakMaxBonus, (streak - 1) * EXP.streakPerDay);
  gainExp(db, EXP.topicBoth + bonus, 'me', ts);
  db.drawings.push({
    id: uid(),
    author: 'partner',
    image: entry.partner.image,
    createdAt: entry.partner.at,
    source: 'topic',
  });
  db.drawings.push({
    id: uid(),
    author: 'me',
    image: entry.mine.image,
    createdAt: entry.mine.at,
    source: 'topic',
  });
  pushNotif(db, 'topic', '서로의 그림이 공개됐어요', `오늘의 주제: ${entry.title}`, '/topic', ts);
  return true;
}

// ---------- 알림 ----------

/** 설정에서 끈 종류면 만들지 않음. @returns 만든 알림 */
export function pushNotif(
  db: MockDb,
  kind: NotifKind,
  title: string,
  body: string,
  link: string,
  ts: Timestamp = now(),
  image?: string,
): Notif | null {
  if (!db.settings.enabled[kind]) return null;
  const n: Notif = { id: uid(), kind, title, body, link, createdAt: ts, read: false };
  if (image) n.image = image;
  db.notifications = [n, ...db.notifications].slice(0, 80);
  return n;
}

export function partnerLabel(db: MockDb): string {
  return db.couple?.partnerNickname || db.partner.name;
}

export function partnerSubject(db: MockDb): string {
  return josa(partnerLabel(db), '이', '가');
}

/**
 * 시간에 따라 생기는 일 (서버 스케줄러 흉내): 주제 도착 알림, 배고픔 알림, 기념일 알림.
 * @returns 새로 만든 알림
 */
export function runScheduled(db: MockDb, ts: Timestamp = now()): Notif[] {
  if (!db.couple?.setupDone) return [];
  const created: Notif[] = [];
  const add = (n: Notif | null) => n && created.push(n);
  const today = dateKey(ts);
  const entry = ensureTopic(db, ts);

  const [hh, mm] = db.settings.topicTime.split(':').map(Number);
  const at = new Date(ts);
  at.setHours(hh, mm, 0, 0);
  if (entry && ts >= at.getTime() && !db.flags.topicNotified.includes(today)) {
    db.flags.topicNotified = [...db.flags.topicNotified, today].slice(-10);
    add(
      pushNotif(
        db,
        'topic',
        '오늘의 주제가 도착했어요',
        `오늘의 주제: ${entry.title}`,
        '/topic',
        ts,
      ),
    );
  }

  const hunger = currentHunger(db.pet, ts);
  if (db.pet.hatched && hunger >= HUNGRY_ALERT && ts - db.flags.hungryNotifiedAt > 6 * HOUR) {
    db.flags.hungryNotifiedAt = ts;
    const name = db.pet.name ?? '펫';
    add(
      pushNotif(
        db,
        'pet',
        `${josa(name, '이', '가')} 배고파요`,
        `배고픔 ${hunger}%. 밥을 주세요`,
        '/pet',
        ts,
      ),
    );
  }

  const ann = db.couple.startedAt ? todayAnniversary(db.couple.startedAt, ts) : null;
  if (ann && !db.flags.anniversaryNotified.includes(today)) {
    db.flags.anniversaryNotified = [...db.flags.anniversaryNotified, today].slice(-10);
    add(pushNotif(db, 'anniversary', `오늘은 ${ann.label}이에요`, '함께한 날을 축하해요', '/', ts));
  }
  return created;
}

// ---------- 커플 ----------

/** 커플 연결: 새 커플과 새 알을 만듦 */
export function startCouple(db: MockDb, ts: Timestamp = now()) {
  db.couple = {
    id: uid(),
    connectedAt: ts,
    startedAt: null,
    partnerNickname: null,
    photo: null,
    setupDone: false,
  };
  db.invite = null;
  db.codeFails = 0;
  db.codeLockUntil = 0;
  db.pet = newPet(ts);
  db.strokes = {};
  db.drawings = [];
  db.messages = [];
  db.topics = {};
  db.moods = {};
  db.exp = freshExpDay(ts);
}
