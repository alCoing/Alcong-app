import { repositories } from '@/data';
import { now } from '@/lib/clock';

import { setupMockTest } from '../../../../../test/mockTest';
import { dropPending, flushPoints, recordFix } from '../recorder';

setupMockTest();

const fix = (i: number) => ({
  lat: 37.5 + i * 0.0001,
  lng: 127,
  accuracy: 8,
  speed: null,
  recordedAt: now() + i * 1000,
});

describe('recorder', () => {
  it('5점이 모이면 자동으로 보내고, 나머지는 flush로 보낸다', async () => {
    const s = await repositories.date.start();
    for (let i = 0; i < 7; i += 1) recordFix(s.id, fix(i));
    await flushPoints();
    expect((await repositories.date.getDetail(s.id)).tracks).toHaveLength(7);
  });

  it('보내기에 실패하면 남겨 뒀다가 다음에 다시 보낸다', async () => {
    const s = await repositories.date.start();
    const spy = jest
      .spyOn(repositories.date, 'uploadPoints')
      .mockRejectedValueOnce(new Error('offline'));
    recordFix(s.id, fix(0));
    await flushPoints();
    spy.mockRestore();
    await flushPoints();
    expect((await repositories.date.getDetail(s.id)).tracks).toHaveLength(1);
  });

  it('dropPending은 그 데이트의 대기 중인 점을 버린다', async () => {
    const s = await repositories.date.start();
    recordFix(s.id, fix(0));
    dropPending(s.id);
    await flushPoints();
    expect((await repositories.date.getDetail(s.id)).tracks).toHaveLength(0);
  });
});
