import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import { disableLock } from '@/features/lock/store';
import type { Provider } from '@/types';

/** 저장된 로그인 세션. 없으면 null */
export function useSession() {
  return useQuery({
    queryKey: queryKeys.session,
    queryFn: () => repositories.auth.restoreSession(),
    staleTime: Infinity,
  });
}

export function useSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (provider: Provider) => repositories.auth.signIn(provider),
    onSuccess: () => qc.invalidateQueries(),
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.auth.signOut(),
    // 이 기기의 앱 잠금은 계정에 묶여 있으므로 함께 끔
    onSuccess: async () => {
      await disableLock().catch(() => {});
      await qc.invalidateQueries();
    },
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.auth.deleteAccount(),
    onSuccess: async () => {
      await disableLock().catch(() => {});
      await qc.invalidateQueries();
    },
  });
}
