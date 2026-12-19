import type { DateRepository } from '@/data/repositories';
import { now } from '@/lib/clock';
import type { DateDetail, DateSession } from '@/types';

import { mutateDates, readDates, type DateDb } from './dateDb';
import { finalizeRecord, MAX_ACCURACY_M, newPhoto, PHOTO_MARGIN_MS, toListItem } from './dateRules';
import { MockServerError } from './guards';
import { uid } from './id';
import { createDraftIfMissing, removePageOfDate } from './notebook.repository';
import { notifyDateSummary } from './dateNotifications';
import { mockRealtime } from './realtime';

const findRecord = (db: DateDb, id: string) => {
  const rec = db.records.find((r) => r.session.id === id);
  if (!rec) throw new MockServerError('notFound', '데이트 기록을 찾을 수 없어요');
  return rec;
};

const active = (db: DateDb) => db.records.find((r) => r.session.status === 'ACTIVE') ?? null;

/** 최신 시작 순 */
const byStartDesc = (a: DateDetail, b: DateDetail) => b.session.startedAt - a.session.startedAt;

/** `yyyyMM` → 그 달 0시(로컬)~다음 달 0시 */
function monthRange(yyyyMM: string): [number, number] {
  const y = Number(yyyyMM.slice(0, 4));
  const m = Number(yyyyMM.slice(4, 6));
  return [new Date(y, m - 1, 1).getTime(), new Date(y, m, 1).getTime()];
}

export const mockDateRepository: DateRepository = {
  getActive: () => readDates((db) => active(db)?.session ?? null),

  // 내가 시작한 건 상대에게 가는 이벤트라 목업에는 받을 기기가 없음
  start: () =>
    mutateDates((db) => {
      const existing = active(db);
      if (existing) return existing.session;
      const s: DateSession = {
        id: uid(),
        status: 'ACTIVE',
        startedBy: 'me',
        startedAt: now(),
        endedAt: null,
        summary: null,
        summaryState: 'pending',
      };
      db.records.push({ session: s, tracks: [], stays: [], photos: [] });
      return s;
    }),

  async end(id) {
    let finished = false;
    const session = await mutateDates((db) => {
      const rec = findRecord(db, id);
      if (rec.session.status === 'ACTIVE') {
        finalizeRecord(rec);
        finished = true;
      }
      return rec.session;
    });
    if (finished) {
      // 서버가 종료 때 수첩 초안을 만들어 둔다 (#33)
      const { page } = await createDraftIfMissing(id);
      mockRealtime.emit({ type: 'date.summary', dateId: id });
      mockRealtime.emit({ type: 'notebook.updated', pageId: page.id });
      const notif = await notifyDateSummary(id);
      if (notif) mockRealtime.emit({ type: 'notification.new', notification: notif });
    }
    return session;
  },

  uploadPoints: (id, points) =>
    mutateDates((db) => {
      const rec = findRecord(db, id);
      if (rec.session.status !== 'ACTIVE') {
        throw new MockServerError('conflict', '이미 끝난 데이트예요');
      }
      const seen = new Set(rec.tracks.map((p) => p.clientPointId));
      let saved = 0;
      for (const p of points) {
        if (seen.has(p.clientPointId)) continue;
        if (p.recordedAt < rec.session.startedAt) continue;
        if (p.accuracy !== null && p.accuracy > MAX_ACCURACY_M) continue;
        seen.add(p.clientPointId);
        rec.tracks.push({ ...p, author: 'me' });
        saved += 1;
      }
      rec.tracks.sort((a, b) => a.recordedAt - b.recordedAt);
      return { saved };
    }),

  getDetail: (id) => readDates((db) => ({ ...findRecord(db, id) })),

  listMonth: (yyyyMM) =>
    readDates((db) => {
      const [from, to] = monthRange(yyyyMM);
      return db.records
        .filter((r) => r.session.startedAt >= from && r.session.startedAt < to)
        .sort(byStartDesc)
        .map(toListItem);
    }),

  listRecent: (limit) =>
    readDates((db) =>
      db.records
        .filter((r) => r.session.status === 'ENDED')
        .sort(byStartDesc)
        .slice(0, limit)
        .map(toListItem),
    ),

  async remove(id) {
    await mutateDates((db) => {
      findRecord(db, id);
      db.records = db.records.filter((r) => r.session.id !== id);
    });
    await removePageOfDate(id);
  },

  addPhotos: (id, photos) =>
    mutateDates((db) => {
      const rec = findRecord(db, id);
      const { startedAt, endedAt } = rec.session;
      const known = (clientId: string) => rec.photos.find((p) => p.clientId === clientId);
      // 일부만 저장되지 않도록 먼저 모두 검사
      for (const input of photos) {
        if (known(input.clientId)) continue;
        if (
          input.takenAt < startedAt - PHOTO_MARGIN_MS ||
          input.takenAt > (endedAt ?? now()) + PHOTO_MARGIN_MS
        ) {
          throw new MockServerError('conflict', '데이트 시간 밖에서 찍은 사진이에요');
        }
      }
      const result = photos.map((input) => {
        const dup = known(input.clientId);
        if (dup) return dup;
        const photo = newPhoto(rec, input, 'me');
        rec.photos.push(photo);
        return photo;
      });
      rec.photos.sort((a, b) => a.takenAt - b.takenAt);
      if (rec.session.summary) rec.session.summary.photoCount = rec.photos.length;
      return result;
    }),

  getPhotos: (id) => readDates((db) => findRecord(db, id).photos),
};
