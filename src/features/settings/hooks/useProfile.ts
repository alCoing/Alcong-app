import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';

/** 내 프로필. 로그인 전이면 null */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => repositories.profile.getMe(),
  });
}

function useInvalidateMe() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: queryKeys.me });
    qc.invalidateQueries({ queryKey: queryKeys.session });
  };
}

export function useUpdateName() {
  const invalidate = useInvalidateMe();
  return useMutation({
    mutationFn: (name: string) => repositories.profile.updateName(name),
    onSuccess: invalidate,
  });
}

export function useUpdatePhoto() {
  const invalidate = useInvalidateMe();
  return useMutation({
    mutationFn: (uri: string | null) => repositories.profile.updatePhoto(uri),
    onSuccess: invalidate,
  });
}

export function useUpdateCouplePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (uri: string | null) => repositories.profile.updateCouplePhoto(uri),
    onSuccess: (couple) => qc.setQueryData(queryKeys.couple, couple),
  });
}
