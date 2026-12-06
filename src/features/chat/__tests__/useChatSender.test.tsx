import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { repositories } from '@/data';
import { mockDevtools } from '@/data/mock/devtools';
import { useChatSender, useMessages } from '@/features/chat/hooks/useMessages';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

// 가짜 타이머에서도 캐시 변경이 바로 화면에 반영되도록
notifyManager.setScheduler((cb) => cb());

async function setup() {
  await mockDevtools.startSample();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = await renderHook(() => ({ list: useMessages(), sender: useChatSender() }), {
    wrapper,
  });
  await waitFor(() => expect(hook.result.current.list.isLoading).toBe(false));
  return hook;
}

const latest = (r: { current: { list: ReturnType<typeof useMessages> } }) =>
  r.current.list.data?.pages[0].items[0];

describe('useChatSender — 낙관적 보내기', () => {
  afterEach(() => jest.restoreAllMocks());

  it('보내는 동안 pending에 보이고, 성공하면 목록 맨 앞으로 옮긴다', async () => {
    const { result } = await setup();

    await act(async () => {
      result.current.sender.send({ kind: 'sticker', sticker: 'love' });
    });

    await waitFor(() => expect(result.current.sender.pending).toHaveLength(0));
    expect(latest(result)).toMatchObject({ author: 'me', kind: 'sticker', sticker: 'love' });
  });

  it('실패하면 failed로 남고, 다시 보내면 성공한다', async () => {
    const { result } = await setup();
    const spy = jest.spyOn(repositories.chat, 'send').mockRejectedValueOnce(new Error('network'));

    await act(async () => {
      result.current.sender.send({ kind: 'text', text: '안녕' });
    });
    await waitFor(() => expect(result.current.sender.pending[0]?.status).toBe('failed'));

    const { tempId } = result.current.sender.pending[0];
    await act(async () => {
      result.current.sender.retry(tempId);
    });
    await waitFor(() => expect(result.current.sender.pending).toHaveLength(0));
    expect(spy).toHaveBeenCalledTimes(2);
    expect(latest(result)).toMatchObject({ author: 'me', text: '안녕' });
  });

  it('실패한 메시지는 지울 수 있다', async () => {
    const { result } = await setup();
    jest.spyOn(repositories.chat, 'send').mockRejectedValueOnce(new Error('network'));

    await act(async () => {
      result.current.sender.send({ kind: 'text', text: '지울 거' });
    });
    await waitFor(() => expect(result.current.sender.pending[0]?.status).toBe('failed'));

    await act(async () => {
      result.current.sender.discard(result.current.sender.pending[0].tempId);
    });
    expect(result.current.sender.pending).toHaveLength(0);
  });
});
