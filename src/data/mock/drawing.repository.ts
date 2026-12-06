import type { DrawingRepository } from '@/data/repositories';
import { now } from '@/lib/clock';
import type { Drawing } from '@/types';

import { mutateDb, readDb } from './db';
import { hasCouple, paginate, requireCouple } from './guards';
import { uid } from './id';
import { EXP, gainExp } from './rules';

const PAGE_SIZE = 20;

export const mockDrawingRepository: DrawingRepository = {
  list: ({ author, cursor }) =>
    readDb((db) => {
      if (!hasCouple(db)) return { items: [], nextCursor: null };
      const items = db.drawings
        .filter((d) => !author || d.author === author)
        .sort((a, b) => b.createdAt - a.createdAt);
      return paginate(items, cursor, PAGE_SIZE);
    }),

  send: (image) =>
    mutateDb((db) => {
      requireCouple(db);
      const drawing: Drawing = {
        id: uid(),
        author: 'me',
        image,
        createdAt: now(),
        source: 'canvas',
      };
      db.drawings.push(drawing);
      gainExp(db, EXP.drawing);
      return drawing;
    }),

  getStrokes: (canvasId) => readDb((db) => db.strokes[canvasId] ?? []),

  saveStroke: (canvasId, stroke) =>
    mutateDb((db) => {
      requireCouple(db);
      (db.strokes[canvasId] ??= []).push(stroke);
    }),

  removeStroke: (canvasId, strokeId) =>
    mutateDb((db) => {
      requireCouple(db);
      db.strokes[canvasId] = (db.strokes[canvasId] ?? []).filter(
        (s) => !(s.id === strokeId && s.author === 'me'),
      );
    }),

  clearStrokes: (canvasId) =>
    mutateDb((db) => {
      requireCouple(db);
      db.strokes[canvasId] = [];
    }),
};
