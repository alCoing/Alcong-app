import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { Stroke, Who } from '@/types';

/** 그림 기록 (최신순, 무한 스크롤). author를 빼면 전체 */
export function useDrawings(author?: Who) {
  return useInfiniteQuery({
    queryKey: queryKeys.drawingList(author ?? 'all'),
    queryFn: ({ pageParam }) => repositories.drawing.list({ author, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useSendDrawing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (image: string) => repositories.drawing.send(image),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.drawings });
      qc.invalidateQueries({ queryKey: queryKeys.pet });
    },
  });
}

/** 공동 캔버스에 저장된 선. 그리는 중인 선은 실시간 이벤트로 받음 */
export function useStrokes(canvasId: string | null) {
  return useQuery({
    queryKey: queryKeys.strokes(canvasId ?? ''),
    queryFn: () => repositories.drawing.getStrokes(canvasId!),
    enabled: !!canvasId,
  });
}

export function useSaveStroke(canvasId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (stroke: Stroke) => repositories.drawing.saveStroke(canvasId, stroke),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.strokes(canvasId) }),
  });
}
