import { buildTimeline, dateStats, sortedPhotos } from '../timeline';
import { detail, min, photo, session, stay, track } from '../testing/fixtures';

const types = (d: Parameters<typeof buildTimeline>[0]) =>
  buildTimeline(d).map((i) =>
    i.type === 'photos' ? `photos(${i.photos.map((p) => p.id)})` : i.type,
  );

describe('buildTimeline', () => {
  it('빈 데이트는 항목이 없다', () => {
    expect(buildTimeline(detail())).toEqual([]);
  });

  it('사진만 있는 데이트는 시간순으로 한 묶음이다 (입력이 섞여 있어도)', () => {
    const d = detail({ photos: [photo('b', 20), photo('a', 5), photo('c', 30)] });
    const items = buildTimeline(d);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ type: 'photos', during: 'move', stayId: null });
    expect(items[0].type === 'photos' && items[0].photos.map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });

  it('위치 없는 사진도 시간으로 자리를 잡는다', () => {
    const d = detail({
      stays: [stay('s1', 10, 40, 37.5, 127)],
      photos: [photo('x', 20, { lat: null, lng: null, locationEstimated: false })],
    });
    expect(types(d)).toEqual(['stay', 'photos(x)']);
  });

  it('장소 → 사진 → 이동 → 장소 순으로 정렬하고 같은 장소 시간대 사진을 묶는다', () => {
    const d = detail({
      stays: [stay('s2', 100, 130, 37.52, 127.02), stay('s1', 10, 60, 37.5, 127)],
      photos: [
        photo('p3', 110),
        photo('p0', 2),
        photo('p1', 20),
        photo('p2', 30),
        photo('pm', 80),
        photo('pz', 150),
      ],
    });
    expect(types(d)).toEqual([
      'photos(p0)', // 첫 장소 도착 전
      'stay',
      'photos(p1,p2)', // 첫 장소에서
      'move',
      'photos(pm)', // 이동 중
      'stay',
      'photos(p3)',
      'photos(pz)', // 마지막 장소 뒤 (같은 묶음 규칙상 이동 쪽)
    ]);
    const stays = buildTimeline(d).filter((i) => i.type === 'stay');
    expect(stays.map((s) => s.id)).toEqual(['stay:s1', 'stay:s2']);
  });

  it('장소 사이 이동 거리는 그 사이 경로 포인트로 재고, 포인트가 없으면 직선 거리', () => {
    const stays = [stay('a', 0, 10, 37.5, 127), stay('b', 20, 30, 37.5, 127.01)];
    const withTrack = buildTimeline(
      detail({
        stays,
        tracks: [
          track('t0', 5, 37.5, 127), // 장소 안 포인트는 제외
          track('t1', 10, 37.5, 127),
          track('t2', 15, 37.5, 127.005),
          track('t3', 20, 37.5, 127.01),
        ],
      }),
    );
    const move = withTrack.find((i) => i.type === 'move');
    expect(move).toMatchObject({ type: 'move', fromId: 'a', toId: 'b', durationSec: 600 });
    // 경도 0.01도 ≈ 880m
    expect(move && move.type === 'move' && move.distanceM).toBeGreaterThan(800);
    expect(move && move.type === 'move' && move.distanceM).toBeLessThan(950);

    const straight = buildTimeline(detail({ stays })).find((i) => i.type === 'move');
    expect(straight && straight.type === 'move' && straight.distanceM).toBeGreaterThan(800);
  });

  it('머문 곳만 있고 사진이 없어도 장소와 이동만 이어진다', () => {
    const d = detail({
      stays: [stay('a', 0, 10, 1, 1), stay('b', 20, 30, 1, 1.001), stay('c', 40, 50, 1, 1.002)],
    });
    expect(types(d)).toEqual(['stay', 'move', 'stay', 'move', 'stay']);
  });

  it('머문 곳 시작·끝 시각 정각의 사진은 그 장소에 들어간다', () => {
    const d = detail({
      stays: [stay('a', 10, 20, 1, 1)],
      photos: [photo('s', 10), photo('e', 20)],
    });
    expect(types(d)).toEqual(['stay', 'photos(s,e)']);
  });
});

describe('dateStats', () => {
  it('요약이 있으면 요약 값을 쓴다', () => {
    const d = detail({
      session: session({
        summary: {
          distanceM: 1234,
          durationSec: 3600,
          stayCount: 3,
          photoCount: 5,
          simplifiedPath: [],
        },
      }),
      photos: [photo('a', 1)],
    });
    expect(dateStats(d, min(999))).toEqual({
      distanceM: 1234,
      durationSec: 3600,
      stayCount: 3,
      photoCount: 5,
    });
  });

  it('요약이 없으면(진행 중) 가진 데이터로 계산한다', () => {
    const d = detail({
      session: session({ status: 'ACTIVE', endedAt: null }),
      tracks: [track('a', 0, 37.5, 127), track('b', 5, 37.5, 127.01)],
      stays: [stay('s', 0, 10, 1, 1)],
      photos: [photo('p', 3), photo('q', 4)],
    });
    const stats = dateStats(d, min(30));
    expect(stats.durationSec).toBe(30 * 60);
    expect(stats.stayCount).toBe(1);
    expect(stats.photoCount).toBe(2);
    expect(stats.distanceM).toBeGreaterThan(800);
  });
});

it('sortedPhotos는 원본을 바꾸지 않는다', () => {
  const input = [photo('b', 2), photo('a', 1)];
  expect(sortedPhotos(input).map((p) => p.id)).toEqual(['a', 'b']);
  expect(input.map((p) => p.id)).toEqual(['b', 'a']);
});
