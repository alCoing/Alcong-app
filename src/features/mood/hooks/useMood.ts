import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { MoodId } from '@/types';

/** 오늘 기분 (나, 상대). 커플이 없으면 null */
export function useTodayMood() {
  return useQuery({
    queryKey: queryKeys.mood,
    queryFn: () => repositories.mood.getToday(),
  });
}

export function useSetMood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mood: MoodId) => repositories.mood.set(mood),
    onSuccess: (today) => qc.setQueryData(queryKeys.mood, today),
  });
}
