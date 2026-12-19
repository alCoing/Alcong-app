import { computeSummary, pickRepresentativeTrack } from '@/lib/dateSummary';
import { simplifyPath } from '@/lib/simplify';

const c = (latitude: number, longitude: number) => ({ latitude, longitude });

describe('simplifyPath', () => {
  it('일직선 위의 점은 양 끝만 남긴다', () => {
    const line = Array.from({ length: 20 }, (_, i) => c(37.5 + i * 0.0001, 127));
    expect(simplifyPath(line)).toEqual([line[0], line[19]]);
  });

  it('꺾이는 점은 남긴다 (ㄱ자)', () => {
    const path = [
      c(37.5, 127),
      c(37.5, 127.001),
      c(37.5, 127.002),
      c(37.501, 127.002),
      c(37.502, 127.002),
    ];
    const out = simplifyPath(path);
    expect(out).toEqual([path[0], path[2], path[4]]);
  });

  it('점이 2개 이하면 그대로', () => {
    expect(simplifyPath([c(1, 1), c(2, 2)])).toHaveLength(2);
    expect(simplifyPath([])).toEqual([]);
  });

  it('허용 오차를 키우면 더 많이 줄어든다', () => {
    const zig = Array.from({ length: 50 }, (_, i) => c(37.5 + i * 0.0001, 127 + (i % 2) * 0.00005));
    expect(simplifyPath(zig, 100).length).toBeLessThan(simplifyPath(zig, 1).length);
  });

  it('수만 점도 스택 오버플로 없이 처리한다', () => {
    const many = Array.from({ length: 30000 }, (_, i) =>
      c(37.5 + i * 0.000001, 127 + Math.sin(i / 50) * 0.001),
    );
    expect(simplifyPath(many).length).toBeLessThan(many.length);
  });
});

describe('computeSummary', () => {
  it('거리·시간·개수를 계산한다', () => {
    // 위도 0.01도(약 1.1km)를 일직선으로
    const track = Array.from({ length: 31 }, (_, i) => ({
      lat: 37.54 + i * (0.01 / 30),
      lng: 127.04,
    }));
    const s = computeSummary({
      track,
      startedAt: 0,
      endedAt: 90 * 60 * 1000,
      stayCount: 2,
      photoCount: 3,
    });
    // 위도 0.01도 ≈ 1.11km
    expect(s.distanceM).toBeGreaterThan(1000);
    expect(s.distanceM).toBeLessThan(1300);
    expect(s.durationSec).toBe(5400);
    expect(s.stayCount).toBe(2);
    expect(s.photoCount).toBe(3);
    expect(s.simplifiedPath.length).toBeLessThanOrEqual(track.length);
  });

  it('경로가 없으면 거리 0', () => {
    expect(
      computeSummary({ track: [], startedAt: 0, endedAt: 1000, stayCount: 0, photoCount: 0 }),
    ).toMatchObject({
      distanceM: 0,
      durationSec: 1,
      simplifiedPath: [],
    });
  });
});

describe('pickRepresentativeTrack', () => {
  const p = (author: 'me' | 'partner', t: number) => ({
    clientPointId: `${author}${t}`,
    lat: 0,
    lng: 0,
    accuracy: 5,
    speed: 1,
    recordedAt: t,
    author,
  });
  it('포인트가 더 많은 사람의 트랙, 시간순', () => {
    const out = pickRepresentativeTrack([p('me', 3), p('partner', 1), p('me', 2)], 'partner');
    expect(out.map((x) => x.recordedAt)).toEqual([2, 3]);
  });
  it('같으면 시작한 사람', () => {
    const out = pickRepresentativeTrack([p('me', 1), p('partner', 2)], 'partner');
    expect(out[0].author).toBe('partner');
  });
});
