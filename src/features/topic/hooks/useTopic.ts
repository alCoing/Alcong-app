import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { DateKey } from '@/types';

/** 오늘의 주제, 연속 일수, 최근 7일. 커플이 없으면 null */
export function useTodayTopic() {
  return useQuery({
    queryKey: queryKeys.topicToday,
    queryFn: () => repositories.topic.getToday(),
  });
}

/** `YYYY-MM` 한 달 기록 */
export function useTopicMonth(yyyyMM: string) {
  return useQuery({
    queryKey: queryKeys.topicMonth(yyyyMM),
    queryFn: () => repositories.topic.getMonth(yyyyMM),
  });
}

export function useTopicByDate(date: DateKey | null) {
  return useQuery({
    queryKey: queryKeys.topicByDate(date ?? ''),
    queryFn: () => repositories.topic.getByDate(date!),
    enabled: !!date,
  });
}

export function useSubmitTopic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (image: string) => repositories.topic.submit(image),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.topic });
      qc.invalidateQueries({ queryKey: queryKeys.pet });
      qc.invalidateQueries({ queryKey: queryKeys.drawings });
      qc.invalidateQueries({ queryKey: queryKeys.notifications });
    },
  });
}

/** 아직 안 그린 상대 콕 찌르기 */
export function usePokePartner() {
  return useMutation({
    mutationFn: () => repositories.topic.poke(),
  });
}
