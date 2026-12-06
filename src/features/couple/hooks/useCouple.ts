import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { CoupleInfoInput } from '@/types';

/** 내 커플. 연결 전이면 null */
export function useCouple() {
  return useQuery({
    queryKey: queryKeys.couple,
    queryFn: () => repositories.couple.getMyCouple(),
  });
}

/** 내 초대 코드 (유효한 코드가 있으면 그대로) */
export function useInvite(enabled = true) {
  return useQuery({
    queryKey: queryKeys.invite,
    queryFn: () => repositories.couple.createInvite(),
    enabled,
  });
}

export function useEnterCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => repositories.couple.enterCode(code),
    onSuccess: (result) => {
      if (result.ok) qc.invalidateQueries();
    },
  });
}

export function useUpdateCoupleInfo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CoupleInfoInput) => repositories.couple.updateInfo(input),
    onSuccess: (couple) => {
      qc.setQueryData(queryKeys.couple, couple);
      qc.invalidateQueries({ queryKey: queryKeys.topic });
    },
  });
}

export function useDisconnect() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.couple.disconnect(),
    onSuccess: () => qc.invalidateQueries(),
  });
}
