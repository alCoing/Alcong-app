import { useCallback, useState } from 'react';

import type { Stroke } from '@/types';

import { appendStroke, lastStrokeOf } from './geometry';

/** 혼자 그리는 캔버스의 선 (오늘의 주제). 저장하지 않고 제출할 때 이미지로 만듭니다 */
export function useLocalStrokes() {
  const [strokes, setStrokes] = useState<Stroke[]>([]);

  const add = useCallback((stroke: Stroke) => setStrokes((list) => appendStroke(list, stroke)), []);

  const undo = useCallback(
    () =>
      setStrokes((list) => {
        const last = lastStrokeOf(list, 'me');
        return last ? list.filter((s) => s.id !== last.id) : list;
      }),
    [],
  );

  const clear = useCallback(() => setStrokes([]), []);

  return { strokes, add, undo, clear };
}
