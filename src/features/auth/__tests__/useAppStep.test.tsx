import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { repositories } from '@/data';
import { setFailReads } from '@/data/mock/db';
import { useAppStep } from '@/features/auth/hooks/useAppStep';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

async function renderStep() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = await renderHook(() => useAppStep(), { wrapper });
  const next = async (action: () => Promise<unknown>) => {
    await act(async () => {
      await action();
      await client.invalidateQueries();
    });
  };
  return { ...hook, next };
}

describe('useAppStep — 단계별 화면 분기', () => {
  it('로그인 → 연결 → 정보 → 알 → 이름 → 홈 순서로 넘어간다', async () => {
    const { result, next } = await renderStep();
    await waitFor(() => expect(result.current).toBe('login'));

    await next(() => repositories.auth.signIn('kakao'));
    await waitFor(() => expect(result.current).toBe('connect'));

    await next(() => repositories.couple.enterCode('K7M2QP'));
    await waitFor(() => expect(result.current).toBe('coupleInfo'));

    await next(() => repositories.couple.updateInfo({ startedAt: '2026-09-01' }));
    await waitFor(() => expect(result.current).toBe('petEgg'));

    await next(() => repositories.pet.hatch());
    await waitFor(() => expect(result.current).toBe('petName'));

    await next(() => repositories.pet.name('콩떡'));
    await waitFor(() => expect(result.current).toBe('app'));
  });

  it('앱을 다시 켜면 저장된 단계에서 시작한다', async () => {
    await repositories.auth.signIn('kakao');
    await repositories.couple.enterCode('K7M2QP');
    const { result } = await renderStep();
    await waitFor(() => expect(result.current).toBe('coupleInfo'));
  });

  it('로그아웃하면 로그인 화면으로 돌아간다 (커플 데이터는 남음)', async () => {
    await repositories.auth.signIn('kakao');
    await repositories.couple.enterCode('K7M2QP');
    const { result, next } = await renderStep();
    await waitFor(() => expect(result.current).toBe('coupleInfo'));
    await next(() => repositories.auth.signOut());
    await waitFor(() => expect(result.current).toBe('login'));
    await next(() => repositories.auth.signIn('apple'));
    await waitFor(() => expect(result.current).toBe('coupleInfo'));
  });

  it('처음 불러오다 실패하면 로그인으로 보내지 않고 오류 단계에 둔다', async () => {
    await repositories.auth.signIn('kakao');
    setFailReads(true);
    const { result } = await renderStep();
    await waitFor(() => expect(result.current).toBe('error'));
  });

  it('오류 단계에서 다시 불러오기가 되면 원래 단계로 간다', async () => {
    await repositories.auth.signIn('kakao');
    setFailReads(true);
    const { result, next } = await renderStep();
    await waitFor(() => expect(result.current).toBe('error'));
    setFailReads(false);
    await next(async () => {});
    await waitFor(() => expect(result.current).toBe('connect'));
  });

  it('한 번 불러온 뒤 다시 불러오기가 실패하면 지금 단계에 머문다', async () => {
    await repositories.auth.signIn('kakao');
    const { result, next } = await renderStep();
    await waitFor(() => expect(result.current).toBe('connect'));
    setFailReads(true);
    await next(async () => {});
    expect(result.current).toBe('connect');
  });
});
