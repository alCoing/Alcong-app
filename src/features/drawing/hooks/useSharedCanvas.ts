import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { PartnerCursor } from '@/components/canvas/DrawingCanvas';
import { appendStroke, lastStrokeOf } from '@/components/canvas/geometry';
import { realtime, repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { Stroke, StrokeChunk } from '@/types';

import { useStrokes } from './useDrawings';

const EMPTY: Stroke[] = [];

/** 상대 펜 위치를 이만큼 못 받으면 숨김 */
const CURSOR_HIDE_MS = 1500;

/**
 * 둘이 같이 쓰는 캔버스 상태.
 * - 저장된 선은 react-query 캐시(`strokes`)에 두고, 내 선·상대 선·실행 취소·모두 지우기를 캐시에 바로 반영합니다.
 * - 상대가 그리는 중인 선과 펜 위치는 실시간 이벤트로 받아 따로 들고 있습니다.
 * - 서버 저장이 실패하면 서버 값으로 다시 맞춥니다.
 */
export function useSharedCanvas(canvasId: string | null) {
  const qc = useQueryClient();
  const query = useStrokes(canvasId);
  const strokes = query.data ?? EMPTY;

  const key = useMemo(() => queryKeys.strokes(canvasId ?? ''), [canvasId]);

  const update = useCallback(
    (fn: (prev: Stroke[]) => Stroke[]) => {
      if (qc.getQueryData(key) === undefined) {
        // 처음 불러오는 중에 취소하면 저장된 선을 잃으므로, 캐시는 두고 바뀐 내용까지 다시 불러옴
        void qc.invalidateQueries({ queryKey: key });
        return;
      }
      // 불러오는 중이던 옛 값이 방금 바꾼 값을 덮지 않도록
      void qc.cancelQueries({ queryKey: key });
      qc.setQueryData<Stroke[]>(key, (prev) => fn(prev ?? []));
    },
    [qc, key],
  );

  const resync = useCallback(
    (e: unknown) => {
      console.warn('[canvas] 서버와 다시 맞춰요', e);
      void qc.invalidateQueries({ queryKey: key });
    },
    [qc, key],
  );

  // ── 상대 ──
  const liveRef = useRef(new Map<string, Stroke>());
  const [liveStrokes, setLiveStrokes] = useState<Stroke[]>(EMPTY);
  const [cursor, setCursor] = useState<PartnerCursor | null>(null);

  useEffect(() => {
    if (!canvasId) return;
    const live = liveRef.current;
    let cursorTimer: ReturnType<typeof setTimeout> | undefined;
    const publishLive = () => setLiveStrokes(live.size ? [...live.values()] : EMPTY);

    const offs = [
      realtime.subscribe('canvas.stroke', ({ stroke: c }) => {
        if (c.author !== 'partner') return;
        const prev = live.get(c.strokeId);
        const next: Stroke = {
          id: c.strokeId,
          author: 'partner',
          color: c.color,
          width: c.width,
          erase: c.erase,
          points: prev ? prev.points.concat(c.points) : c.points,
        };
        if (c.done) {
          live.delete(c.strokeId);
          update((list) => appendStroke(list, next));
        } else {
          live.set(c.strokeId, next);
        }
        publishLive();
      }),
      realtime.subscribe('canvas.cursor', ({ x, y, color }) => {
        setCursor({ x, y, color });
        clearTimeout(cursorTimer);
        cursorTimer = setTimeout(() => setCursor(null), CURSOR_HIDE_MS);
      }),
      realtime.subscribe('canvas.removed', ({ strokeId }) => {
        update((list) => list.filter((s) => s.id !== strokeId));
      }),
      realtime.subscribe('canvas.cleared', () => {
        live.clear();
        publishLive();
        update(() => []);
      }),
    ];
    return () => {
      offs.forEach((off) => off());
      clearTimeout(cursorTimer);
      live.clear();
      setLiveStrokes(EMPTY);
      setCursor(null);
    };
  }, [canvasId, update]);

  // ── 나 ──
  const sendChunk = useCallback((chunk: StrokeChunk) => {
    realtime.send({ type: 'canvas.stroke', stroke: chunk });
    const n = chunk.points.length;
    if (n >= 2 && !chunk.done) {
      realtime.send({
        type: 'canvas.cursor',
        x: chunk.points[n - 2],
        y: chunk.points[n - 1],
        color: chunk.color,
      });
    }
  }, []);

  const addMine = useCallback(
    (stroke: Stroke) => {
      if (!canvasId) return;
      update((list) => appendStroke(list, stroke));
      repositories.drawing.saveStroke(canvasId, stroke).catch(resync);
    },
    [canvasId, update, resync],
  );

  const mineLast = lastStrokeOf(strokes, 'me');

  const undo = useCallback(() => {
    if (!canvasId || !mineLast) return;
    update((list) => list.filter((s) => s.id !== mineLast.id));
    realtime.send({ type: 'canvas.removed', strokeId: mineLast.id });
    repositories.drawing.removeStroke(canvasId, mineLast.id).catch(resync);
  }, [canvasId, mineLast, update, resync]);

  const clear = useCallback(() => {
    if (!canvasId) return;
    update(() => []);
    realtime.send({ type: 'canvas.cleared' });
    repositories.drawing.clearStrokes(canvasId).catch(resync);
  }, [canvasId, update, resync]);

  return {
    strokes,
    liveStrokes,
    cursor,
    isLoading: query.isLoading,
    canUndo: !!mineLast,
    sendChunk,
    addMine,
    undo,
    clear,
  };
}
