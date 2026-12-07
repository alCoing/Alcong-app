import type { Couple, Page } from '@/types';

import type { MockDb } from './db';

/** 목업 서버 오류. 서버 연동 뒤에는 서버 오류 코드로 바뀝니다 */
export class MockServerError extends Error {
  constructor(
    public code: 'unauthorized' | 'noCouple' | 'conflict' | 'notFound' | 'network',
    message: string,
  ) {
    super(message);
    this.name = 'MockServerError';
  }
}

export function requireUser(db: MockDb) {
  if (!db.user) throw new MockServerError('unauthorized', '로그인이 필요해요');
  return db.user;
}

export function requireCouple(db: MockDb) {
  requireUser(db);
  if (!db.couple) throw new MockServerError('noCouple', '커플 연결이 필요해요');
  return db.couple;
}

export function hasCouple(db: MockDb) {
  return !!db.user && !!db.couple;
}

export function toCouple(db: MockDb): Couple {
  const c = requireCouple(db);
  return { ...c, partner: { ...db.partner } };
}

/** 최신순 목록을 커서(건너뛸 개수)로 자름 */
export function paginate<T>(items: T[], cursor: string | null | undefined, size: number): Page<T> {
  const start = cursor ? Number(cursor) : 0;
  const end = start + size;
  return { items: items.slice(start, end), nextCursor: end < items.length ? String(end) : null };
}
