import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { SendMessageInput } from '@/types';

/** 채팅 메시지 (최신순, 위로 스크롤하면 이전 페이지) */
export function useMessages() {
  return useInfiniteQuery({
    queryKey: queryKeys.messages,
    queryFn: ({ pageParam }) => repositories.chat.list({ cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SendMessageInput) => repositories.chat.send(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.messages });
      qc.invalidateQueries({ queryKey: queryKeys.pet });
    },
  });
}

export function useMarkMessagesRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.chat.markRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.messages }),
  });
}

export function useReactMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, emoji }: { id: string; emoji: string | null }) =>
      repositories.chat.react(id, emoji),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.messages }),
  });
}
