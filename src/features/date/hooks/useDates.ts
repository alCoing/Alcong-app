import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import { now } from '@/lib/clock';
import type { YearMonth } from '@/types';

import { isFutureMonth, shiftMonth } from '../records';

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

/**
 * 월별 목록. `yyyyMM`.
 * 달을 옮기는 동안 이전 달 데이터를 그대로 두어(`isPlaceholderData`) 로딩 화면이 깜빡이지 않게 하고,
 * 앞뒤 달을 미리 불러 둔다.
 */
export function useDateMonth(yyyyMM: YearMonth) {
  const qc = useQueryClient();

  useEffect(() => {
    const neighbours = [shiftMonth(yyyyMM, -1)];
    if (!isFutureMonth(shiftMonth(yyyyMM, 1), now())) neighbours.push(shiftMonth(yyyyMM, 1));
    for (const month of neighbours) {
      void qc.prefetchQuery({
        queryKey: queryKeys.dateMonth(month),
        queryFn: () => repositories.date.listMonth(month),
      });
    }
  }, [qc, yyyyMM]);

  return useQuery({
    queryKey: queryKeys.dateMonth(yyyyMM),
    queryFn: () => repositories.date.listMonth(yyyyMM),
    placeholderData: keepPreviousData,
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
    onSuccess: (_data, id) => {
      // 지운 데이트의 상세를 다시 불러오다 "없음" 오류가 화면에 비치지 않게 먼저 치운다
      qc.removeQueries({ queryKey: queryKeys.dateDetail(id) });
      return qc.invalidateQueries({ queryKey: queryKeys.dates });
    },
  });
}
