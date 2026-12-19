/**
 * 가짜 상대방 (목업 전용).
 * 실제로는 상대 기기에서 서버를 거쳐 실시간 이벤트로 오는 일들을 흉내 냅니다.
 * 개발자 패널과 목업 Repository(채팅 자동 답장)가 부릅니다.
 */
import { now } from '@/lib/clock';
import { dateKey } from '@/lib/date';
import type { DateSession, Message, MoodId, Notif } from '@/types';

import { mutateDbNow, type MockDb } from './db';
import { mutateDatesNow } from './dateDb';
import { createDraftIfMissing } from './notebook.repository';
import { mutateNotebookNow } from './notebookDb';
import { finalizeRecord, newPhoto } from './dateRules';
import { placeholderPhoto } from './dateSeed';
import { uid } from './id';
import { mockRealtime } from './realtime';
import { notifyDateSummary, notifyNotebook } from './dateNotifications';
import { partnerLabel, pushNotif, startCouple } from './rules';

const REPLIES = [
  '오 진짜?',
  'ㅋㅋㅋㅋ 귀엽다',
  '나도 보고 싶어',
  '밥 먹었어?',
  '오늘 퇴근하고 전화할게',
  '오늘 뭐 먹을까?',
  '좋아 좋아',
  '헐 대박',
  '지금 뭐 해?',
];
const MOODS: MoodId[] = ['good', 'flutter', 'calm', 'tired', 'sad', 'angry'];

const pick = <T>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];

// ---------- 타이머 ----------

const timers = new Set<ReturnType<typeof setTimeout>>();

function later(ms: number, fn: () => void) {
  const t = setTimeout(() => {
    timers.delete(t);
    fn();
  }, ms);
  timers.add(t);
}

/** 예약된 상대 행동을 모두 멈춤 (초기화, 테스트) */
export function stopPartner() {
  timers.forEach(clearTimeout);
  timers.clear();
}

function notify(n: Notif | null) {
  if (n) mockRealtime.emit({ type: 'notification.new', notification: n });
}

const coupled = (db: MockDb) => !!db.user && !!db.couple;

// ---------- 커플 ----------

/** 상대가 내 초대 코드를 입력함. 내가 코드를 만든 상태여야 함 */
export async function partnerAcceptInvite(): Promise<boolean> {
  const ok = await mutateDbNow((db) => {
    if (!db.user || db.couple || !db.invite || db.invite.expiresAt <= now()) return false;
    startCouple(db);
    return true;
  });
  if (ok) mockRealtime.emit({ type: 'couple.connected' });
  return ok;
}

// ---------- 채팅 ----------

/** 상대가 내 메시지를 모두 읽음 */
export async function partnerReadMine() {
  const t = now();
  const changed = await mutateDbNow((db) => {
    let n = 0;
    for (const m of db.messages) {
      if (m.author === 'me' && !m.readAt) {
        m.readAt = t;
        n++;
      }
    }
    return n > 0;
  });
  if (changed) mockRealtime.emit({ type: 'message.read', until: t });
}

export async function partnerSendMessage(text: string = pick(REPLIES)) {
  await partnerReadMine();
  const result = await mutateDbNow((db) => {
    if (!coupled(db)) return null;
    const message: Message = {
      id: uid(),
      author: 'partner',
      kind: 'text',
      text,
      createdAt: now(),
      readAt: null,
      reactions: {},
    };
    db.messages.push(message);
    // 채팅 화면을 보고 있으면 알림을 만들지 않음
    const notif =
      mockRealtime.getMyScreen() === 'chat'
        ? null
        : pushNotif(db, 'chat', partnerLabel(db), text, '/chat');
    return { message, notif };
  });
  if (!result) return;
  mockRealtime.emit({ type: 'message.new', message: result.message });
  notify(result.notif);
}

/** 내가 메시지를 보내면 상대가 잠시 뒤 읽고 답장 */
export function scheduleAutoReply() {
  if (!mockRealtime.getPartnerPresence().online) return;
  later(1400, () => {
    void partnerReadMine();
    later(1800, () => void partnerSendMessage());
  });
}

// ---------- 기분 ----------

export async function partnerSetMood(mood: MoodId = pick(MOODS)) {
  const ok = await mutateDbNow((db) => {
    if (!coupled(db)) return false;
    const today = dateKey();
    db.moods[today] = { ...db.moods[today], partner: mood };
    return true;
  });
  if (ok) mockRealtime.emit({ type: 'mood.updated' });
}

// ---------- 접속 ----------

export function partnerSetOnline(online: boolean) {
  mockRealtime.setPartnerPresence({ online, screen: online ? 'home' : null });
}

// ---------- 데이트 ----------

/** 상대가 데이트를 시작함. 이미 진행 중이면 아무 일도 없음 */
export async function partnerStartDate() {
  const session = await mutateDatesNow((db) => {
    if (db.records.some((r) => r.session.status === 'ACTIVE')) return null;
    const s: DateSession = {
      id: uid(),
      status: 'ACTIVE',
      startedBy: 'partner',
      startedAt: now(),
      endedAt: null,
      summary: null,
      summaryState: 'pending',
    };
    db.records.push({ session: s, tracks: [], stays: [], photos: [] });
    return s;
  });
  if (!session) return;
  mockRealtime.emit({ type: 'date.started', session });
  notify(
    await mutateDbNow((db) =>
      coupled(db)
        ? pushNotif(
            db,
            'dateStart',
            partnerLabel(db),
            '데이트를 시작했어요. 같이 기록해 봐요!',
            '/',
          )
        : null,
    ),
  );
}

/** 상대가 진행 중인 데이트를 끝냄 */
export async function partnerEndDate() {
  const session = await mutateDatesNow((db) => {
    const rec = db.records.find((r) => r.session.status === 'ACTIVE');
    if (!rec) return null;
    finalizeRecord(rec);
    return rec.session;
  });
  if (!session) return;
  const { page } = await createDraftIfMissing(session.id);
  mockRealtime.emit({ type: 'date.ended', session });
  mockRealtime.emit({ type: 'date.summary', dateId: session.id });
  mockRealtime.emit({ type: 'notebook.updated', pageId: page.id });
  notify(await notifyDateSummary(session.id));
}

/** 상대가 진행 중인 데이트에 사진을 더함 (색 블록) */
export async function partnerAddPhoto() {
  const result = await mutateDatesNow((db) => {
    const rec = db.records.find((r) => r.session.status === 'ACTIVE');
    if (!rec) return null;
    const photo = newPhoto(
      rec,
      {
        uri: placeholderPhoto(rec.photos.length),
        takenAt: now(),
        lat: null,
        lng: null,
        clientId: uid(),
      },
      'partner',
    );
    rec.photos.push(photo);
    return { dateId: rec.session.id, photo };
  });
  if (result) mockRealtime.emit({ type: 'date.photoAdded', ...result });
}

// ---------- 수첩 ----------

const NOTE_SAMPLES = [
  '오늘 같이 걸어서 너무 좋았어.',
  '사진 속 네 표정이 제일 좋아.',
  '다음에도 여기 또 오자!',
  '맛있는 거 먹고 수다 떤 날. 행복했어.',
  '날씨가 좋아서 더 기억에 남을 것 같아.',
];

/** 상대가 수첩 페이지에 한마디를 남김. 페이지를 정하지 않으면 가장 최근 데이트 페이지에 */
export async function partnerWriteNote(pageId?: string, text: string = pick(NOTE_SAMPLES)) {
  const page = await mutateNotebookNow((db) => {
    const target = pageId
      ? db.pages.find((p) => p.id === pageId)
      : [...db.pages].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!target) return null;
    target.notes.partner = text;
    target.draft = false;
    target.updatedAt = now();
    return target;
  });
  if (page) {
    mockRealtime.emit({ type: 'notebook.updated', pageId: page.id });
    notify(await notifyNotebook(page.id));
  }
  return !!page;
}

/** 상대가 수첩 페이지에 스티커를 붙임. 페이지를 정하지 않으면 가장 최근 데이트 페이지에 */
export async function partnerAddSticker(pageId?: string, stickerId = 'heart') {
  const page = await mutateNotebookNow((db) => {
    const target = pageId
      ? db.pages.find((p) => p.id === pageId)
      : [...db.pages].sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    if (!target) return null;
    const top = target.placements.reduce((m, p) => Math.max(m, p.z), -1);
    target.placements.push({
      id: uid(),
      kind: 'sticker',
      refId: stickerId,
      x: 0.2 + Math.random() * 0.6,
      y: 0.2 + Math.random() * 0.5,
      rotation: (Math.random() - 0.5) * 0.8,
      scale: 1,
      z: top + 1,
    });
    target.draft = false;
    target.updatedAt = now();
    return target;
  });
  if (page) {
    mockRealtime.emit({ type: 'notebook.updated', pageId: page.id });
    notify(await notifyNotebook(page.id));
  }
  return !!page;
}
