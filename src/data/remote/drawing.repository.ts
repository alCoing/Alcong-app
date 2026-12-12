import type { DrawingRepository } from '@/data/repositories';
import type { Stroke } from '@/types';

import type { ApiCanvasSession, ApiDrawing, ApiPage } from './apiTypes';
import { isApiError } from './errors';
import { api } from './http';
import { getMyId } from './identity';
import { toDrawing, toStroke } from './mappers';
import { remoteRealtime } from './realtime';
import { getCanvasSessionId, setCanvasSessionId } from './session';
import { uploadImage } from './upload';

const PAGE_SIZE = 20;

export const remoteDrawingRepository: DrawingRepository = {
  async list({ author, cursor }) {
    try {
      const res = await api.get<ApiPage<ApiDrawing>>('/drawings', {
        from: author === 'me' ? 'me' : author === 'partner' ? 'partner' : undefined,
        cursor: cursor ?? undefined,
        limit: PAGE_SIZE,
      });
      const myId = getMyId();
      return { items: res.items.map((d) => toDrawing(d, myId)), nextCursor: res.nextCursor };
    } catch (e) {
      if (isApiError(e, 'COUPLE_NOT_FOUND')) return { items: [], nextCursor: null };
      throw e;
    }
  },

  async send(image) {
    const { key, width, height } = await uploadImage(image, 'DRAWING');
    const myId = getMyId();
    // 같이 그리기 세션이 열려 있으면 그 결과로 보냄 (세션이 끝남). 없으면 자유 그림
    if (getCanvasSessionId()) {
      try {
        const drawing = await api.post<ApiDrawing>('/canvas/session/send', {
          imageKey: key,
          width,
          height,
        });
        setCanvasSessionId(null);
        return toDrawing(drawing, myId);
      } catch (e) {
        if (!isApiError(e, 'CANVAS_SESSION_NOT_FOUND')) throw e;
        setCanvasSessionId(null);
      }
    }
    const drawing = await api.post<ApiDrawing>('/drawings', {
      kind: 'FREE',
      imageKey: key,
      width,
      height,
    });
    return toDrawing(drawing, myId);
  },

  /** 같이 그리기 세션의 선들. 세션이 없으면 새로 만듦 (`canvasId`는 쓰지 않음: 커플당 세션 1개) */
  async getStrokes(): Promise<Stroke[]> {
    const session = await api.post<ApiCanvasSession>('/canvas/session');
    setCanvasSessionId(session.id);
    const myId = getMyId();
    return session.strokes.map((s) => toStroke(s, myId));
  },

  saveStroke: (_canvasId, stroke) => remoteRealtime.saveStroke(stroke),
  removeStroke: (_canvasId, strokeId) => remoteRealtime.undoStroke(strokeId),
  clearStrokes: () => remoteRealtime.clearCanvas(),
};
