/**
 * 샘플 커플 데이터. 온보딩을 건너뛰고 D+97 상태의 커플로 시작합니다.
 */
import { HOUR, MINUTE, now } from '@/lib/clock';
import { addDays, dateKey } from '@/lib/date';
import type { Message, Timestamp } from '@/types';

import { emptyDb, MOCK_PARTNER, type MockDb } from './db';
import { uid } from './id';

export const SAMPLE = {
  myName: '민지',
  dday: 97,
} as const;

const CHAT_LINES = [
  ['me', '오늘 점심 뭐 먹었어?'],
  ['partner', '김치찌개! 너는?'],
  ['me', '샐러드… 배고파 ㅠ'],
  ['partner', 'ㅋㅋㅋ 저녁에 맛있는 거 먹자'],
  ['me', '좋아 떡볶이 어때'],
  ['partner', '콜'],
  ['me', '오늘 몇 시에 끝나?'],
  ['partner', '6시쯤! 끝나고 전화할게'],
] as const;

export function createSampleDb(ts: Timestamp = now(), clockOffset = 0): MockDb {
  const db = emptyDb();
  const today = dateKey(ts);
  const connectedAt = ts - 40 * 24 * HOUR;

  db.clockOffset = clockOffset;
  db.user = { id: 'me', name: SAMPLE.myName, provider: 'kakao', photo: null };
  db.partner = { ...MOCK_PARTNER };
  db.couple = {
    id: uid(),
    connectedAt,
    startedAt: addDays(today, -(SAMPLE.dday - 1)),
    partnerNickname: null,
    photo: null,
    setupDone: true,
  };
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
    text: '오늘 뭐 하고 놀까?',
    createdAt: ts - 30 * MINUTE,
    readAt: null,
    reactions: {},
  });
  db.messages = messages;

  db.moods = { [today]: { partner: 'flutter' } };
  // 시드를 만든 시점의 알림은 이미 보낸 것으로 침
  db.flags.anniversaryNotified = [today];
  return db;
}
