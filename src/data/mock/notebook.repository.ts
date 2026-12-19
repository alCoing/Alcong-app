import type { NotebookRepository } from '@/data/repositories';
import { now } from '@/lib/clock';
import { buildDraftPage, normalizeNote, resolvePagePhotos } from '@/lib/notebook';
import { sanitizePlacements } from '@/lib/placement';
import type { NotebookPage, PageAttachment, YearMonth } from '@/types';

import { peekDates } from './dateDb';
import { MockServerError } from './guards';
import { uid } from './id';
import {
  mutateNotebook,
  mutateNotebookNow,
  notFound,
  readNotebook,
  type NotebookDb,
} from './notebookDb';
import { mockRealtime } from './realtime';

const findPage = (db: NotebookDb, id: string) => {
  const page = db.pages.find((p) => p.id === id);
  if (!page) throw notFound();
  return page;
};

/** 오래된 날짜가 먼저 (수첩은 앞에서 뒤로 넘긴다) */
const byDateAsc = (a: NotebookPage, b: NotebookPage) =>
  a.date === b.date ? a.updatedAt - b.updatedAt : a.date < b.date ? -1 : 1;

/**
 * 끝난 데이트의 초안을 만든다. 이미 있으면 그대로. 서버가 데이트 종료 때 하는 일 (#33).
 * 지연 없이 동작해서 데이트 종료 직후 바로 부를 수 있다.
 */
export async function createDraftIfMissing(dateId: string) {
  const detail = await peekDates((db) => db.records.find((r) => r.session.id === dateId) ?? null);
  if (!detail) throw new MockServerError('notFound', '데이트 기록을 찾을 수 없어요');
  if (detail.session.status !== 'ENDED') {
    throw new MockServerError('conflict', '끝난 데이트만 수첩에 남길 수 있어요');
  }
  const { page, created } = await mutateNotebookNow((db) => {
    const existing = db.pages.find((p) => p.dateSessionId === dateId);
    if (existing) return { page: existing, created: false };
    const draft = buildDraftPage(detail, uid(), now());
    db.pages.push(draft);
    return { page: draft, created: true };
  });
  return { page, created };
}

/** 데이트를 지우면 그 페이지도 함께 지운다 */
export function removePageOfDate(dateId: string) {
  return mutateNotebookNow((db) => {
    db.pages = db.pages.filter((p) => p.dateSessionId !== dateId);
  });
}

export const mockNotebookRepository: NotebookRepository = {
  listMonths: () =>
    readNotebook((db) => [...new Set(db.pages.map((p) => p.month))].sort().reverse()),

  getMonth: async (yyyyMM: YearMonth) => {
    const pages = await readNotebook((db) =>
      db.pages.filter((p) => p.month === yyyyMM).sort(byDateAsc),
    );
    const ids = new Set(pages.map((p) => p.dateSessionId));
    const photoCount = await peekDates((db) =>
      db.records.filter((r) => ids.has(r.session.id)).reduce((n, r) => n + r.photos.length, 0),
    );
    return {
      month: yyyyMM,
      coverTitle: `${Number(yyyyMM.slice(4, 6))}월 우리들의 만남`,
      dateCount: pages.length,
      photoCount,
      pages,
    };
  },

  getPage: (id) => readNotebook((db) => findPage(db, id)),

  async ensureDraftFromDate(dateId) {
    const { page, created } = await createDraftIfMissing(dateId);
    if (created) mockRealtime.emit({ type: 'notebook.updated', pageId: page.id });
    return page;
  },

  // 내가 쓰는 건 상대에게 가는 이벤트라 목업에는 받을 기기가 없음
  saveNote: (pageId, text) =>
    mutateNotebook((db) => {
      const page = findPage(db, pageId);
      page.notes.me = normalizeNote(text);
      page.draft = false;
      page.updatedAt = now();
      return page;
    }),

  async savePagePhotos(pageId, photoIds) {
    const dateId = await readNotebook((db) => findPage(db, pageId).dateSessionId);
    const photos = await peekDates(
      (db) => db.records.find((r) => r.session.id === dateId)?.photos ?? [],
    );
    return mutateNotebook((db) => {
      const page = findPage(db, pageId);
      page.photos = resolvePagePhotos(photos, photoIds);
      page.draft = false;
      page.updatedAt = now();
      return page;
    });
  },

  // 서버는 presign 업로드 뒤 주소를 받는다 (#34). 목업은 로컬 주소를 그대로 둔다
  addAttachment: (pageId, input) =>
    mutateNotebook((db) => {
      const page = findPage(db, pageId);
      if (!(input.aspect > 0)) throw new MockServerError('conflict', '그림 크기가 올바르지 않아요');
      const attachment: PageAttachment = {
        id: uid(),
        kind: input.kind,
        uri: input.uri,
        aspect: input.aspect,
        author: 'me',
        createdAt: now(),
      };
      page.attachments.push(attachment);
      page.updatedAt = now();
      return attachment;
    }),

  removeAttachment: (pageId, attachmentId) =>
    mutateNotebook((db) => {
      const page = findPage(db, pageId);
      page.attachments = page.attachments.filter((a) => a.id !== attachmentId);
      page.placements = sanitizePlacements(
        page.placements.filter((p) => !(p.kind === 'drawing' && p.refId === attachmentId)),
        new Set(page.attachments.map((a) => a.id)),
      );
      page.updatedAt = now();
      return page;
    }),

  savePlacements: (pageId, placements) =>
    mutateNotebook((db) => {
      const page = findPage(db, pageId);
      page.placements = sanitizePlacements(placements, new Set(page.attachments.map((a) => a.id)));
      page.draft = false;
      page.updatedAt = now();
      return page;
    }),
};
