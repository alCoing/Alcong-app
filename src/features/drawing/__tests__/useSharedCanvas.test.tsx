import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { repositories } from '@/data';
import { mockRealtime } from '@/data/mock/realtime';
import { useSharedCanvas } from '@/features/drawing/hooks/useSharedCanvas';
import type { Stroke, StrokeChunk } from '@/types';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

// 가짜 타이머에서도 캐시 변경이 바로 화면에 반영되도록
notifyManager.setScheduler((cb) => cb());

async function setup() {
  await repositories.auth.signIn('kakao');
  await repositories.couple.enterCode('K7M2QP');
  const couple = await repositories.couple.getMyCouple();
  const canvasId = couple!.id;

  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const hook = await renderHook(() => useSharedCanvas(canvasId), { wrapper });
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return { ...hook, canvasId };
}

const mine = (id: string): Stroke => ({
  id,
  author: 'me',
  color: '#23252B',
  width: 0.016,
  erase: false,
  points: [0.1, 0.1, 0.2, 0.2],
});

const partnerChunk = (points: number[], done: boolean): StrokeChunk => ({
  strokeId: 'p1',
  author: 'partner',
  color: '#5B95D6',
  width: 0.012,
  erase: false,
  points,
  done,
});

describe('useSharedCanvas — 같이 그리는 캔버스', () => {
  it('상대 선은 그리는 동안 따로 보이다가 다 그리면 선 목록에 들어간다', async () => {
    const { result } = await setup();

    await act(async () => {
      mockRealtime.emit({ type: 'canvas.stroke', stroke: partnerChunk([0.1, 0.1], false) });
    });
    expect(result.current.liveStrokes).toHaveLength(1);
    expect(result.current.strokes).toHaveLength(0);

    await act(async () => {
      mockRealtime.emit({ type: 'canvas.stroke', stroke: partnerChunk([0.2, 0.3], true) });
    });
    expect(result.current.liveStrokes).toHaveLength(0);
    expect(result.current.strokes).toHaveLength(1);
    expect(result.current.strokes[0].points).toEqual([0.1, 0.1, 0.2, 0.3]);
  });

  it('내 선은 바로 보이고 서버에도 저장된다', async () => {
    const { result, canvasId } = await setup();

    await act(async () => {
      result.current.addMine(mine('m1'));
    });
    expect(result.current.strokes.map((s) => s.id)).toEqual(['m1']);
    await waitFor(async () =>
      expect(await repositories.drawing.getStrokes(canvasId)).toHaveLength(1),
    );
  });

  it('실행 취소는 내 마지막 선만 지운다', async () => {
    const { result, canvasId } = await setup();

    await act(async () => {
      result.current.addMine(mine('m1'));
    });
    await act(async () => {
      mockRealtime.emit({ type: 'canvas.stroke', stroke: partnerChunk([0.5, 0.5], true) });
    });
    expect(result.current.canUndo).toBe(true);

    await act(async () => {
      result.current.undo();
    });
    expect(result.current.strokes.map((s) => s.id)).toEqual(['p1']);
    expect(result.current.canUndo).toBe(false);
    await waitFor(async () =>
      expect((await repositories.drawing.getStrokes(canvasId)).map((s) => s.id)).toEqual([]),
    );
  });

  it('상대가 모두 지우면 내 화면도 비워진다', async () => {
    const { result } = await setup();

    await act(async () => {
      result.current.addMine(mine('m1'));
    });
    await act(async () => {
      mockRealtime.emit({ type: 'canvas.cleared' });
    });
    expect(result.current.strokes).toHaveLength(0);
  });

  it('상대 펜 위치는 잠시 뒤 사라진다', async () => {
    const { result } = await setup();

    await act(async () => {
      mockRealtime.emit({ type: 'canvas.cursor', x: 0.3, y: 0.4, color: '#5B95D6' });
    });
    expect(result.current.cursor).toEqual({ x: 0.3, y: 0.4, color: '#5B95D6' });

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(result.current.cursor).toBeNull();
  });
});
