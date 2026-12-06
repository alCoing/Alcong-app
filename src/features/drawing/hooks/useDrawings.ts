import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { Who } from '@/types';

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

/**
 * 공동 캔버스에 저장된 선. 그리는 중인 선은 실시간 이벤트로 받음 (`useSharedCanvas`).
 * 화면을 나가 있는 동안 상대가 그렸을 수 있어서 들어올 때마다 다시 불러옵니다.
 */
export function useStrokes(canvasId: string | null) {
  return useQuery({
    queryKey: queryKeys.strokes(canvasId ?? ''),
    queryFn: () => repositories.drawing.getStrokes(canvasId!),
    enabled: !!canvasId,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}
