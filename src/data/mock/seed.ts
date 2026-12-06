/**
 * 샘플 커플 데이터. 온보딩을 건너뛰고 Figma 홈(130:70)과 같은 상태로 시작합니다.
 * D+97, 🔥5일, 콩떡 Lv.3, 배고픔 35%, 애정도 62%, 경험치 60/100
 */
import { HOUR, MINUTE, now } from '@/lib/clock';
import { addDays, dateKey, daysBetween } from '@/lib/date';
import type { Drawing, Message, Timestamp } from '@/types';

import { emptyDb, freshExpDay, MOCK_PARTNER, type MockDb, type MockTopicEntry } from './db';
import { DOODLE_KINDS, makeDoodle } from './doodles';
import { uid } from './id';
import { topicForDay } from './rules';

export const SAMPLE = {
  myName: '민지',
  dday: 97,
  streak: 5,
  petName: '콩떡',
  petExp: 260,
  hunger: 35,
  affection: 62,
} as const;

const CHAT_LINES = [
  ['me', '오늘 점심 뭐 먹었어?'],
  ['partner', '김치찌개! 너는?'],
  ['me', '샐러드… 배고파 ㅠ'],
  ['partner', 'ㅋㅋㅋ 저녁에 맛있는 거 먹자'],
  ['me', '좋아 떡볶이 어때'],
  ['partner', '콜'],
  ['me', '콩떡이 밥 줬어?'],
  ['partner', '아 까먹었다 지금 줄게'],
] as const;

export function createSampleDb(ts: Timestamp = now(), clockOffset = 0): MockDb {
  const db = emptyDb();
  const today = dateKey(ts);
  const coupleId = uid();
  const connectedAt = ts - 40 * 24 * HOUR;
  const startKey = dateKey(connectedAt);

  db.clockOffset = clockOffset;
  db.user = { id: 'me', name: SAMPLE.myName, provider: 'kakao', photo: null };
  db.partner = { ...MOCK_PARTNER };
  db.couple = {
    id: coupleId,
    connectedAt,
    startedAt: addDays(today, -(SAMPLE.dday - 1)),
    partnerNickname: null,
    photo: null,
    setupDone: true,
  };
  db.pet = {
    name: SAMPLE.petName,
    hatched: true,
    species: 'alcong',
    hunger: SAMPLE.hunger,
    affection: SAMPLE.affection,
    exp: SAMPLE.petExp,
    lastUpdated: ts,
    care: { date: today, feed: 0, pat: 0 },
  };
  db.exp = freshExpDay(ts);

  // 채팅: 지난 12일 동안의 대화 + 오늘 상대가 보낸 안 읽은 메시지
  const messages: Message[] = [];
  for (let d = 12; d >= 1; d--) {
    CHAT_LINES.forEach(([author, text], i) => {
      const at = ts - d * 24 * HOUR + i * 7 * MINUTE;
      messages.push({
        id: uid(),
        author,
        kind: 'text',
        text,
        createdAt: at,
        readAt: author === 'me' ? at + MINUTE : null,
        reactions: {},
      });
    });
  }
  messages.push({
    id: uid(),
    author: 'partner',
    kind: 'text',
    text: '오늘 주제 재밌다 ㅋㅋ',
    createdAt: ts - 30 * MINUTE,
    readAt: null,
    reactions: {},
  });
  db.messages = messages;

  // 그림: 번갈아 보낸 6장
  const drawings: Drawing[] = DOODLE_KINDS.map((kind, i) => ({
    id: uid(),
    author: i % 2 === 0 ? 'partner' : 'me',
    image: makeDoodle(kind),
    createdAt: ts - (12 - i * 2) * 24 * HOUR,
    source: 'canvas',
  }));
  db.drawings = drawings;

  // 주제: 어제까지 5일 연속 둘 다 완료, 6일 전은 나만, 7~8일 전은 둘 다
  const topics: Record<string, MockTopicEntry> = {};
  for (let d = 8; d >= 1; d--) {
    const key = addDays(today, -d);
    const both = d !== SAMPLE.streak + 1;
    const at = ts - d * 24 * HOUR;
    topics[key] = {
      date: key,
      title: topicForDay(coupleId, daysBetween(startKey, key)),
      mine: { image: makeDoodle(), at },
      partner: both ? { image: makeDoodle(), at: at + HOUR } : undefined,
      rewarded: both,
    };
  }
  db.topics = topics;

  db.moods = { [today]: { partner: 'flutter' } };
  // 시드를 만든 시점의 알림은 이미 보낸 것으로 침
  db.flags.topicNotified = [today];
  db.flags.anniversaryNotified = [today];
  return db;
}
