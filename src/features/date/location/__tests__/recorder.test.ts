import AsyncStorage from '@react-native-async-storage/async-storage';

import { repositories } from '@/data';
import { now } from '@/lib/clock';
import { uid } from '@/lib/id';

import { setupMockTest } from '../../../../../test/mockTest';
import { appendPoints, listChunks } from '../pointStore';
import { dropPending, flushPoints } from '../recorder';

setupMockTest();

beforeEach(async () => {
  await AsyncStorage.clear();
});

const point = (i: number) => ({
  clientPointId: uid(),
  lat: 37.5 + i * 0.0001,
  lng: 127,
  accuracy: 8,
  speed: null,
  recordedAt: now() + i * 1000,
});

describe('recorder', () => {
  it('쌓인 점을 보내고 보낸 조각은 지운다', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0), point(1)], 1);
    await appendPoints(s.id, [point(2)], 2);
    await flushPoints();
    expect((await repositories.date.getDetail(s.id)).tracks).toHaveLength(3);
    expect(await listChunks()).toHaveLength(0);
  });

  it('보내기에 실패하면 남겨 뒀다가 다음에 다시 보낸다', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0)]);
    const spy = jest
      .spyOn(repositories.date, 'uploadPoints')
      .mockRejectedValueOnce(new Error('offline'));
    await flushPoints();
    expect(await listChunks()).toHaveLength(1);
    spy.mockRestore();
    await flushPoints();
    expect((await repositories.date.getDetail(s.id)).tracks).toHaveLength(1);
    expect(await listChunks()).toHaveLength(0);
  });

  it('같은 점을 다시 보내도 중복 저장되지 않는다', async () => {
    const s = await repositories.date.start();
    const p = point(0);
    await appendPoints(s.id, [p], 1);
    await appendPoints(s.id, [p], 2);
    await flushPoints();
    expect((await repositories.date.getDetail(s.id)).tracks).toHaveLength(1);
  });

  it('dropPending은 그 데이트에 쌓인 점을 버린다', async () => {
    const s = await repositories.date.start();
    await appendPoints(s.id, [point(0)]);
    await dropPending(s.id);
    await flushPoints();
    expect((await repositories.date.getDetail(s.id)).tracks).toHaveLength(0);
  });
});
