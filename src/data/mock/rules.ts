/**
 * 서버 규칙 흉내 (목업 전용).
 * 실제로는 서버가 판단하는 규칙입니다. 화면과 훅에서는 이 파일을 쓰지 말고 Repository 결과만 쓰세요.
 */
import { HOUR, MINUTE, now } from '@/lib/clock';
import { dateKey } from '@/lib/date';
import { todayAnniversary } from '@/lib/dday';
import { CODE_CHARS, CODE_LENGTH } from '@/lib/inviteCode';
import { josa } from '@/lib/text';
import type { Notif, NotifKind, Timestamp } from '@/types';

import type { MockDb } from './db';
import { uid } from './id';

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
  // 옛 저장본에는 새 종류의 설정이 없다 (없으면 켜진 것)
  if (db.settings.enabled[kind] === false) return null;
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
 * 시간에 따라 생기는 일 (서버 스케줄러 흉내): 기념일 알림.
 * @returns 새로 만든 알림
 */
export function runScheduled(db: MockDb, ts: Timestamp = now()): Notif[] {
  if (!db.couple?.setupDone) return [];
  const created: Notif[] = [];
  const today = dateKey(ts);

  const ann = db.couple.startedAt ? todayAnniversary(db.couple.startedAt, ts) : null;
  if (ann && !db.flags.anniversaryNotified.includes(today)) {
    db.flags.anniversaryNotified = [...db.flags.anniversaryNotified, today].slice(-10);
    const n = pushNotif(
      db,
      'anniversary',
      `오늘은 ${ann.label}이에요`,
      '함께한 날을 축하해요',
      '/',
      ts,
    );
    if (n) created.push(n);
  }
  return created;
}

// ---------- 커플 ----------

/** 커플 연결: 새 커플을 만듦 */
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
  db.messages = [];
  db.moods = {};
}
