/**
 * 가짜 상대방 (목업 전용).
 * 실제로는 상대 기기에서 서버를 거쳐 실시간 이벤트로 오는 일들을 흉내 냅니다.
 * 개발자 패널과 목업 Repository(채팅 자동 답장)가 부릅니다.
 */
import { MINUTE, now } from '@/lib/clock';
import { dateKey } from '@/lib/date';
import type { Message, MoodId, Notif, Stroke } from '@/types';

import { mutateDbNow, type MockDb } from './db';
import { makeDoodle } from './doodles';
import { uid } from './id';
import { mockRealtime } from './realtime';
import {
  EXP,
  ensureTopic,
  gainChatExp,
  gainExp,
  partnerLabel,
  partnerSubject,
  pushNotif,
  rewardIfBoth,
  startCouple,
} from './rules';

const REPLIES = [
  '오 진짜?',
  'ㅋㅋㅋㅋ 귀엽다',
  '나도 보고 싶어',
  '밥 먹었어?',
  '오늘 퇴근하고 전화할게',
  '콩떡이 밥 줬어?',
  '그림 잘 그렸다 ㅋㅋ',
  '좋아 좋아',
  '헐 대박',
  '지금 뭐 해?',
];
const MOODS: MoodId[] = ['good', 'flutter', 'calm', 'tired', 'sad', 'angry'];
const PEN_COLORS = ['#5B9BD5', '#6FAE7F', '#9B6BD1'];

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
  stopCanvas();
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
    gainChatExp(db, 'partner');
    // 채팅 화면을 보고 있으면 알림을 만들지 않음
    const notif =
      mockRealtime.getMyScreen() === 'chat'
        ? null
        : pushNotif(db, 'chat', partnerLabel(db), text, '/chat');
    return { message, notif };
  });
  if (!result) return;
  mockRealtime.emit({ type: 'message.new', message: result.message });
  mockRealtime.emit({ type: 'pet.updated' });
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

// ---------- 그림 ----------

export async function partnerSendDrawing() {
  const result = await mutateDbNow((db) => {
    if (!coupled(db)) return null;
    const image = makeDoodle();
    const drawing = {
      id: uid(),
      author: 'partner' as const,
      image,
      createdAt: now(),
      source: 'canvas' as const,
    };
    db.drawings.push(drawing);
    gainExp(db, EXP.drawing, 'partner');
    const notif = pushNotif(
      db,
      'drawing',
      `${partnerSubject(db)} 그림을 보냈어요`,
      '눌러서 그림 보기',
      '/drawing/history',
      now(),
      image,
    );
    return { drawing, notif };
  });
  if (!result) return;
  mockRealtime.emit({ type: 'drawing.new', drawing: result.drawing });
  mockRealtime.emit({ type: 'pet.updated' });
  notify(result.notif);
}

// ---------- 오늘의 주제 ----------

export async function partnerSubmitTopic() {
  const result = await mutateDbNow((db) => {
    if (!coupled(db)) return null;
    const entry = ensureTopic(db);
    if (!entry || entry.partner) return null;
    entry.partner = { image: makeDoodle(), at: now() };
    gainExp(db, 0, 'partner');
    const before = db.notifications.length;
    const revealed = rewardIfBoth(db, entry.date);
    if (!revealed) {
      pushNotif(
        db,
        'topic',
        `${partnerSubject(db)} 오늘의 주제를 그렸어요`,
        `'${entry.title}' 나도 그리러 가기`,
        '/topic',
      );
    }
    return { revealed, notifs: db.notifications.slice(0, db.notifications.length - before) };
  });
  if (!result) return;
  mockRealtime.emit({ type: result.revealed ? 'topic.revealed' : 'topic.partnerSubmitted' });
  mockRealtime.emit({ type: 'pet.updated' });
  result.notifs.forEach(notify);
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
  if (!online) partnerLeaveCanvas();
  mockRealtime.setPartnerPresence({ online, screen: online ? 'home' : null });
}

// ---------- 실시간 공동 캔버스 ----------

let inCanvas = false;
let canvasTimer: ReturnType<typeof setTimeout> | undefined;

function stopCanvas() {
  inCanvas = false;
  clearTimeout(canvasTimer);
}

export function isPartnerInCanvas() {
  return inCanvas;
}

/** 상대가 캔버스에 들어와서 선을 그리기 시작함 */
export async function partnerEnterCanvas() {
  if (inCanvas) return;
  const notif = await mutateDbNow((db) => {
    if (!coupled(db)) return undefined;
    // 그리는 중 알림은 10분에 한 번만
    if (now() - db.flags.drawingNowNotifiedAt <= 10 * MINUTE) return null;
    db.flags.drawingNowNotifiedAt = now();
    if (mockRealtime.getMyScreen() === 'canvas') return null;
    return pushNotif(
      db,
      'drawingNow',
      `${partnerSubject(db)} 그림을 그리는 중이에요`,
      '같이 그리러 가기',
      '/drawing',
    );
  });
  if (notif === undefined) return;
  inCanvas = true;
  mockRealtime.setPartnerPresence({ online: true, screen: 'canvas' });
  notify(notif);
  drawOneStroke();
}

export function partnerLeaveCanvas() {
  if (!inCanvas) return;
  stopCanvas();
  mockRealtime.setPartnerPresence({ online: true, screen: 'home' });
}

/** 동그라미, 물결, 별 중 하나를 40ms마다 4점씩 그림 */
function drawOneStroke() {
  if (!inCanvas) return;
  const color = pick(PEN_COLORS);
  const pts = strokeShape();
  const stroke: Stroke = {
    id: uid(),
    author: 'partner',
    color,
    width: 0.012,
    erase: false,
    points: [],
  };
  let i = 0;

  const step = () => {
    if (!inCanvas) return;
    const next = Math.min(pts.length, i + 8);
    const chunk = pts.slice(i, next);
    i = next;
    stroke.points.push(...chunk);
    const done = i >= pts.length;
    mockRealtime.emit({
      type: 'canvas.stroke',
      stroke: {
        strokeId: stroke.id,
        author: 'partner',
        color,
        width: stroke.width,
        erase: false,
        points: chunk,
        done,
      },
    });
    mockRealtime.emit({ type: 'canvas.cursor', x: pts[i - 2], y: pts[i - 1], color });
    if (!done) {
      canvasTimer = setTimeout(step, 40);
      return;
    }
    void mutateDbNow((db) => {
      if (!db.couple) return;
      (db.strokes[db.couple.id] ??= []).push(stroke);
    });
    canvasTimer = setTimeout(drawOneStroke, 1200 + Math.random() * 1500);
  };
  step();
}

function strokeShape(): number[] {
  const cx = 0.2 + Math.random() * 0.6;
  const cy = 0.2 + Math.random() * 0.6;
  const r = 0.05 + Math.random() * 0.12;
  const shape = Math.random();
  const total = 36;
  const pts: number[] = [];
  for (let i = 0; i <= total; i++) {
    const t = i / total;
    let x: number;
    let y: number;
    if (shape < 0.4) {
      x = cx + Math.cos(t * Math.PI * 2) * r;
      y = cy + Math.sin(t * Math.PI * 2) * r;
    } else if (shape < 0.7) {
      x = cx - r * 1.5 + t * r * 3;
      y = cy + Math.sin(t * Math.PI * 4) * r * 0.4;
    } else {
      const a = t * Math.PI * 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      x = cx + Math.cos(a - Math.PI / 2) * rr;
      y = cy + Math.sin(a - Math.PI / 2) * rr;
    }
    pts.push(x, y);
  }
  return pts;
}
