import AsyncStorage from '@react-native-async-storage/async-storage';

import { ingestFixes } from '../ingest';
import { clearSession, listChunks } from '../pointStore';
import { handleTaskLocations, onTaskFixes, toFixes, type TaskLocation } from '../taskHandler';
import { clearTrackingState, readTrackingState, writeTrackingState } from '../trackingState';

const T0 = 1_700_000_000_000;
const loc = (i: number, over: Partial<TaskLocation['coords']> = {}): TaskLocation => ({
  coords: { latitude: 37.5 + i * 0.0002, longitude: 127, accuracy: 8, speed: 1.2, ...over },
  timestamp: T0 + i * 10_000,
});

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('toFixes', () => {
  it('음수 속도는 알 수 없음으로 바꾼다', () => {
    expect(toFixes([loc(0, { speed: -1 })])[0].speed).toBeNull();
    expect(toFixes([loc(0)])[0]).toMatchObject({ lat: 37.5, lng: 127, recordedAt: T0, speed: 1.2 });
  });
});

describe('ingestFixes', () => {
  it('걸러서 기기에 쌓고, 이어서 받으면 직전 점 기준으로 거른다', async () => {
    const a = await ingestFixes('s1', toFixes([loc(0), loc(1, { accuracy: 200 }), loc(2)]));
    expect(a).toHaveLength(2);
    const b = await ingestFixes('s1', toFixes([loc(2), loc(3)])); // loc(2)는 이미 기록됨(시간 같음)
    expect(b).toHaveLength(1);
    const points = (await listChunks('s1')).flatMap((c) => c.points);
    expect(points).toHaveLength(3);
    expect(new Set(points.map((p) => p.clientPointId)).size).toBe(3);
  });

  it('다른 데이트 것은 따로 쌓는다', async () => {
    await ingestFixes('s1', toFixes([loc(0)]));
    await ingestFixes('s2', toFixes([loc(0)]));
    expect(await listChunks('s1')).toHaveLength(1);
    await clearSession('s1');
    expect(await listChunks('s1')).toHaveLength(0);
    expect(await listChunks('s2')).toHaveLength(1);
  });
});

describe('handleTaskLocations', () => {
  it('기록 중인 데이트가 없으면 아무것도 하지 않는다', async () => {
    await handleTaskLocations([loc(0)]);
    expect(await listChunks()).toEqual([]);
  });

  it('기록 중이면 쌓고 구독자에게 알린다', async () => {
    await writeTrackingState({ sessionId: 's1', last: null });
    const got: number[] = [];
    const off = onTaskFixes((fixes) => got.push(fixes.length));
    await handleTaskLocations([loc(0), loc(1)]);
    off();
    expect(got).toEqual([2]);
    expect((await readTrackingState())?.last?.recordedAt).toBe(T0 + 10_000);
    await clearTrackingState();
    expect(await readTrackingState()).toBeNull();
  });
});
