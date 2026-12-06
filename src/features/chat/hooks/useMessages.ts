import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useState } from 'react';

import { repositories } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import { now } from '@/lib/clock';
import { uid } from '@/lib/id';
import type { Message, Page, SendMessageInput } from '@/types';

import type { PendingMessage } from '../rows';

/** 채팅 메시지 (최신순, 위로 스크롤하면 이전 페이지) */
export function useMessages() {
  return useInfiniteQuery({
    queryKey: queryKeys.messages,
    queryFn: ({ pageParam }) => repositories.chat.list({ cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

/**
 * 메시지 보내기. 보내는 동안은 `pending`에 먼저 보여 주고(낙관적 표시),
 * 성공하면 받은 메시지를 캐시 맨 앞에 넣고, 실패하면 `failed`로 남겨 다시 보낼 수 있게 합니다.
 */
export function useChatSender() {
  const qc = useQueryClient();
  const [pending, setPending] = useState<PendingMessage[]>([]);

  const attempt = async (p: PendingMessage) => {
    try {
      const sent = await repositories.chat.send(p.input);
      qc.setQueryData<InfiniteData<Page<Message>, string | null>>(queryKeys.messages, (old) => {
        if (!old || old.pages.length === 0) return old;
        if (old.pages.some((page) => page.items.some((m) => m.id === sent.id))) return old;
        const [first, ...rest] = old.pages;
        return { ...old, pages: [{ ...first, items: [sent, ...first.items] }, ...rest] };
      });
      setPending((list) => list.filter((x) => x.tempId !== p.tempId));
      void qc.invalidateQueries({ queryKey: queryKeys.messages });
      void qc.invalidateQueries({ queryKey: queryKeys.pet });
    } catch {
      setPending((list) =>
        list.map((x) => (x.tempId === p.tempId ? { ...x, status: 'failed' } : x)),
      );
    }
  };

  const send = (input: SendMessageInput) => {
    const p: PendingMessage = {
      tempId: `temp-${uid()}`,
      input,
      createdAt: now(),
      status: 'sending',
    };
    setPending((list) => [...list, p]);
    void attempt(p);
  };

  const retry = (tempId: string) => {
    const p = pending.find((x) => x.tempId === tempId);
    if (!p) return;
    const again: PendingMessage = { ...p, createdAt: now(), status: 'sending' };
    setPending((list) => list.map((x) => (x.tempId === tempId ? again : x)));
    void attempt(again);
  };

  const discard = (tempId: string) => {
    setPending((list) => list.filter((x) => x.tempId !== tempId));
  };

  return { pending, send, retry, discard };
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
