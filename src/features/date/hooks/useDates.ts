import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { YearMonth } from '@/types';

/** 진행 중인 데이트. 없으면 null. 앱을 다시 켜도 서버(목업은 저장소) 기준으로 복구됩니다 */
export function useActiveDate() {
  return useQuery({
    queryKey: queryKeys.dateActive,
    queryFn: () => repositories.date.getActive(),
  });
}

/** 상세 (요약, 경로, 머문 곳, 사진) */
export function useDateDetail(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.dateDetail(id ?? ''),
    queryFn: () => repositories.date.getDetail(id!),
    enabled: !!id,
  });
}

/** 월별 목록. `yyyyMM` */
export function useDateMonth(yyyyMM: YearMonth) {
  return useQuery({
    queryKey: queryKeys.dateMonth(yyyyMM),
    queryFn: () => repositories.date.listMonth(yyyyMM),
  });
}

export function useRecentDates(limit = 5) {
  return useQuery({
    queryKey: queryKeys.dateRecent(limit),
    queryFn: () => repositories.date.listRecent(limit),
  });
}

/** 시작. 상대가 이미 시작했으면 그 데이트에 합류합니다 */
export function useStartDate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.date.start(),
    onSuccess: (session) => {
      qc.setQueryData(queryKeys.dateActive, session);
      void qc.invalidateQueries({ queryKey: queryKeys.dates });
    },
  });
}

export function useEndDate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.date.end(id),
    onSuccess: (session) => {
      qc.setQueryData(queryKeys.dateActive, null);
      void qc.invalidateQueries({ queryKey: queryKeys.dates });
      void qc.invalidateQueries({ queryKey: queryKeys.dateDetail(session.id) });
    },
  });
}

export function useRemoveDate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.date.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.dates }),
  });
}
