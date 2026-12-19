import AsyncStorage from '@react-native-async-storage/async-storage';

import { repositories } from '@/data';
import { now } from '@/lib/clock';
import { uid } from '@/lib/id';
import { useNetworkStore } from '@/lib/network';

import { setupMockTest } from '../../../../../test/mockTest';
import { appendPoints, listChunks } from '../pointStore';
import { QUEUE_MAX_POINTS } from '../queue';
import { enforceQueueCap, flushPoints, hasPending, resetUploaderForTest } from '../uploader';

setupMockTest();

beforeEach(async () => {
  await AsyncStorage.clear();
  resetUploaderForTest();
  useNetworkStore.setState({ connected: true, simulatedOffline: false });
});

const point = (i: number) => ({
  clientPointId: uid(),
  lat: 37.5 + i * 0.0001,
  lng: 127,
  accuracy: 8,
  speed: null,
  recordedAt: now() + i * 1000,
});

const tracks = async (id: string) => (await repositories.date.getDetail(id)).tracks;

describe('uploader', () => {
  it('보내고 나면 큐가 비고 서버에 저장된다', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0), point(1)], 1);
    await appendPoints(s.id, [point(2)], 2);
    expect(await flushPoints({ force: true })).toBe(true);
    expect(await tracks(s.id)).toHaveLength(3);
    expect(await hasPending(s.id)).toBe(false);
  });

  it('오프라인이면 보내지 않고 큐를 그대로 둔다', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0)]);
    useNetworkStore.setState({ simulatedOffline: true });
    expect(await flushPoints({ force: true })).toBe(false);
    expect(await hasPending(s.id)).toBe(true);
    useNetworkStore.setState({ simulatedOffline: false });
    expect(await flushPoints({ force: true })).toBe(true);
    expect(await tracks(s.id)).toHaveLength(1);
  });

  it('실패하면 큐를 유지하고 백오프 동안은 강제가 아니면 다시 시도하지 않는다', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0)]);
    const spy = jest.spyOn(repositories.date, 'uploadPoints').mockRejectedValueOnce(new Error('x'));
    expect(await flushPoints({ force: true })).toBe(false);
    expect(await hasPending(s.id)).toBe(true);

    expect(await flushPoints()).toBe(false); // 5초 백오프 중
    expect(spy).toHaveBeenCalledTimes(1);

    jest.setSystemTime(now() + 11_000);
    expect(await flushPoints()).toBe(true);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(await tracks(s.id)).toHaveLength(1);
    spy.mockRestore();
  });

  it('응답을 못 받아 다시 보내도 서버가 중복을 걸러서 한 번만 저장된다 (at-least-once)', async () => {
    const s = await repositories.date.start();
    const p = point(0);
    await appendPoints(s.id, [p], 1);
    const real = repositories.date.uploadPoints;
    // 서버에는 저장됐지만 응답이 유실된 경우
    const spy = jest
      .spyOn(repositories.date, 'uploadPoints')
      .mockImplementationOnce(async (id, pts) => {
        await real(id, pts);
        throw new Error('timeout');
      });
    expect(await flushPoints({ force: true })).toBe(false);
    expect(await hasPending(s.id)).toBe(true);
    jest.setSystemTime(now() + 11_000);
    expect(await flushPoints()).toBe(true);
    expect(await tracks(s.id)).toHaveLength(1);
    spy.mockRestore();
  });

  it('끝난 데이트의 점은 영구 오류라 버린다 (앱을 다시 켰을 때 남은 큐 정리)', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0)]);
    await repositories.date.end(s.id);
    expect(await flushPoints({ force: true })).toBe(true);
    expect(await hasPending(s.id)).toBe(false);
  });

  it('앱을 다시 켠 뒤(새 호출)에도 남은 큐를 이어서 보낸다', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0)]);
    useNetworkStore.setState({ simulatedOffline: true });
    await flushPoints({ force: true });
    // 재시작을 흉내: 백오프 상태 초기화
    resetUploaderForTest();
    useNetworkStore.setState({ simulatedOffline: false });
    expect(await flushPoints({ force: true })).toBe(true);
    expect(await tracks(s.id)).toHaveLength(1);
  });

  it('상한을 넘으면 오래된 점부터 버린다', async () => {
    const big = Array.from({ length: 1000 }, (_, i) => point(i));
    const n = QUEUE_MAX_POINTS / 1000;
    for (let i = 0; i < n + 2; i += 1) await appendPoints('s', big, i + 1);
    await enforceQueueCap();
    const left = await listChunks('s');
    expect(left.reduce((a, c) => a + c.points.length, 0)).toBe(QUEUE_MAX_POINTS);
    // 가장 최근 조각은 남아 있다
    expect(left[left.length - 1].key).toContain(String(n + 2).padStart(15, '0'));
  });
});
