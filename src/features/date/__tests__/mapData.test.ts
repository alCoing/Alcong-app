import {
  buildPhotoMarkers,
  buildRouteSegments,
  buildStayMarkers,
  photosOfSelection,
  staysOfSelection,
  unlocatedPhotos,
} from '../mapData';
import { detail, photo, session, stay, track } from '../testing/fixtures';

describe('buildRouteSegments — 경로를 사람별로 나눈다', () => {
  it('포인트도 요약 경로도 없으면 빈 배열', () => {
    expect(buildRouteSegments(detail())).toEqual([]);
  });

  it('둘 다 기록했으면 나와 상대를 따로, 나 먼저 돌려준다', () => {
    const tracks = [
      track('p1', 0, 37.5, 127.0, 'partner'),
      track('p2', 10, 37.51, 127.01, 'partner'),
      track('m1', 0, 37.5, 127.0, 'me'),
      track('m2', 10, 37.52, 127.02, 'me'),
    ];
    const routes = buildRouteSegments(detail({ tracks }));
    expect(routes.map((r) => r.author)).toEqual(['me', 'partner']);
    expect(routes[0].coordinates).toEqual([
      { latitude: 37.5, longitude: 127.0 },
      { latitude: 37.52, longitude: 127.02 },
    ]);
  });

  it('한 사람만 기록했고 요약 경로가 있으면 요약 경로를 그 사람 것으로 쓴다', () => {
    const d = detail({
      session: session({
        startedBy: 'partner',
        summary: {
          distanceM: 1,
          durationSec: 1,
          stayCount: 0,
          photoCount: 0,
          simplifiedPath: [
            { lat: 1, lng: 2 },
            { lat: 3, lng: 4 },
          ],
        },
      }),
      tracks: [track('p1', 0, 1, 2, 'partner'), track('p2', 5, 3, 4, 'partner')],
    });
    const routes = buildRouteSegments(d);
    expect(routes).toHaveLength(1);
    expect(routes[0]).toMatchObject({ author: 'partner' });
    expect(routes[0].coordinates).toEqual([
      { latitude: 1, longitude: 2 },
      { latitude: 3, longitude: 4 },
    ]);
  });

  it('요약이 아직 없으면 포인트를 직접 단순화한다', () => {
    const tracks = [
      track('m1', 0, 37.5, 127.0),
      track('m2', 1, 37.5, 127.0005),
      track('m3', 2, 37.5, 127.001),
    ];
    const routes = buildRouteSegments(detail({ tracks }));
    expect(routes).toHaveLength(1);
    // 일직선이라 가운데 점이 빠진다
    expect(routes[0].coordinates).toHaveLength(2);
  });

  it('포인트가 한 개뿐인 사람은 선으로 그리지 않는다', () => {
    expect(buildRouteSegments(detail({ tracks: [track('m1', 0, 37.5, 127)] }))).toEqual([]);
  });
});

describe('buildStayMarkers', () => {
  it('시간순으로 이름과 체류 시간을 붙인다', () => {
    const markers = buildStayMarkers([stay('b', 60, 90, 37.6, 127.1), stay('a', 0, 50, 37.5, 127)]);
    expect(markers.map((m) => m.id)).toEqual(['a', 'b']);
    expect(markers[0]).toMatchObject({ kind: 'stay', label: '장소 a', caption: '50분' });
  });

  it('이름이 없으면 "머문 곳"', () => {
    const s = { ...stay('a', 0, 10, 1, 2), placeName: null };
    expect(buildStayMarkers([s])[0].label).toBe('머문 곳');
  });
});

describe('사진 마커', () => {
  const located = photo('p1', 10);
  const estimated = photo('p2', 20, { locationEstimated: true });
  const nowhere = photo('p3', 5, { lat: null, lng: null });

  it('위치가 있는 사진만 핀이 되고, 추정 위치는 표시한다', () => {
    const markers = buildPhotoMarkers([located, estimated, nowhere]);
    expect(markers.map((m) => m.id)).toEqual(['p1', 'p2']);
    expect(markers[0].estimated).toBe(false);
    expect(markers[1].estimated).toBe(true);
  });

  it('위치 없는 사진은 따로 모은다 (촬영순)', () => {
    const other = photo('p4', 1, { lat: null, lng: null });
    expect(unlocatedPhotos([located, nowhere, other]).map((p) => p.id)).toEqual(['p4', 'p3']);
  });

  it('선택한 핀 묶음의 사진과 머문 곳을 가려낸다', () => {
    const markers = [
      ...buildPhotoMarkers([located, estimated]),
      ...buildStayMarkers([stay('s', 0, 30, 1, 2)]),
    ];
    const selection = { markers, clustered: true };
    expect(photosOfSelection(selection, [estimated, located, nowhere]).map((p) => p.id)).toEqual([
      'p1',
      'p2',
    ]);
    expect(staysOfSelection(selection)).toEqual(['s']);
  });
});
