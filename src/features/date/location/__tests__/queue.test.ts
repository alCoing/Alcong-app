import type { Chunk } from '../pointStore';
import {
  backoffDelay,
  BACKOFF_MAX_MS,
  chunksToDrop,
  countPoints,
  isPermanentUploadError,
  takeBatch,
} from '../queue';

const chunk = (key: string, sessionId: string, n: number): Chunk => ({
  key,
  sessionId,
  points: Array.from({ length: n }, (_, i) => ({
    clientPointId: `${key}-${i}`,
    lat: 0,
    lng: 0,
    accuracy: null,
    speed: null,
    recordedAt: i,
  })),
});

describe('takeBatch', () => {
  it('상한 안에서 앞 조각부터 담는다', () => {
    const chunks = [chunk('a', 's', 3), chunk('b', 's', 3), chunk('c', 's', 3)];
    expect(takeBatch(chunks, 7).map((c) => c.key)).toEqual(['a', 'b']);
  });
  it('첫 조각이 상한보다 커도 하나는 담는다', () => {
    expect(takeBatch([chunk('a', 's', 10)], 4).map((c) => c.key)).toEqual(['a']);
  });
  it('한 번에 한 데이트만 담는다', () => {
    const chunks = [chunk('a', 's1', 1), chunk('b', 's2', 1), chunk('c', 's1', 1)];
    expect(takeBatch(chunks, 100).map((c) => c.key)).toEqual(['a', 'c']);
  });
  it('비어 있으면 빈 배열', () => {
    expect(takeBatch([])).toEqual([]);
  });
});

describe('chunksToDrop', () => {
  it('상한 이하면 버리지 않는다', () => {
    expect(chunksToDrop([chunk('a', 's', 5)], 5)).toEqual([]);
  });
  it('넘치면 가장 오래된 조각부터 필요한 만큼만 버린다', () => {
    const chunks = [chunk('a', 's', 4), chunk('b', 's', 4), chunk('c', 's', 4)];
    expect(chunksToDrop(chunks, 8)).toEqual(['a']);
    expect(chunksToDrop(chunks, 5)).toEqual(['a', 'b']);
    expect(countPoints(chunks)).toBe(12);
  });
});

describe('backoffDelay', () => {
  it('두 배씩 늘고 상한에서 멈춘다', () => {
    expect([0, 1, 2, 3, 4].map(backoffDelay)).toEqual([0, 5000, 10000, 20000, 40000]);
    expect(backoffDelay(30)).toBe(BACKOFF_MAX_MS);
  });
});

describe('isPermanentUploadError', () => {
  it('끝났거나 없는 데이트는 영구 오류', () => {
    expect(isPermanentUploadError({ code: 'conflict' })).toBe(true);
    expect(isPermanentUploadError({ code: 'notFound' })).toBe(true);
    expect(isPermanentUploadError({ status: 404 })).toBe(true);
    expect(isPermanentUploadError({ status: 409 })).toBe(true);
  });
  it('네트워크·서버·제한·로그인 갱신은 다시 시도', () => {
    expect(isPermanentUploadError(new Error('Network request failed'))).toBe(false);
    expect(isPermanentUploadError({ code: 'network' })).toBe(false);
    expect(isPermanentUploadError({ status: 500 })).toBe(false);
    expect(isPermanentUploadError({ status: 429 })).toBe(false);
    expect(isPermanentUploadError({ status: 408 })).toBe(false);
    expect(isPermanentUploadError({ status: 401 })).toBe(false);
    expect(isPermanentUploadError(null)).toBe(false);
  });
});
