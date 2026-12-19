/**
 * 데이트 지도 화면용 변환 (순수 함수): 상세 데이터 → 경로 구간, 머문 곳·사진 마커.
 * 지도 SDK나 화면에 의존하지 않아서 단위 테스트로 확인한다.
 */
import type { MapMarker, MapSelection } from '@/components/map/types';
import type { Coordinate } from '@/lib/geo';
import { formatDuration } from '@/lib/dateFormat';
import { simplifyPath } from '@/lib/simplify';
import type { DateDetail, DatePhoto, Stay, TrackPoint, Who } from '@/types';

export type RouteSegment = {
  id: string;
  author: Who;
  coordinates: Coordinate[];
};

const toCoord = (p: { lat: number; lng: number }): Coordinate => ({
  latitude: p.lat,
  longitude: p.lng,
});

const byTime = (a: TrackPoint, b: TrackPoint) => a.recordedAt - b.recordedAt;

/**
 * 지도에 그릴 경로를 기록한 사람별로 나눈다 (나 먼저).
 * - 한 사람만 기록했고 서버가 단순화한 경로(요약)가 있으면 그걸 쓴다.
 * - 둘 다 기록했으면 각자의 경로를 따로 단순화한다 (요약의 경로는 대표 한 사람 것뿐이라서).
 * - 포인트가 없고 요약 경로만 있으면 시작한 사람의 경로로 본다.
 */
export function buildRouteSegments(detail: DateDetail): RouteSegment[] {
  const { session, tracks } = detail;
  const summaryPath = (session.summary?.simplifiedPath ?? []).map(toCoord);

  const byAuthor: Record<Who, TrackPoint[]> = { me: [], partner: [] };
  for (const p of tracks) byAuthor[p.author].push(p);
  const authors = (['me', 'partner'] as const).filter((w) => byAuthor[w].length > 1);

  if (authors.length === 0) {
    return summaryPath.length > 1
      ? [{ id: `route:${session.startedBy}`, author: session.startedBy, coordinates: summaryPath }]
      : [];
  }
  if (authors.length === 1 && summaryPath.length > 1) {
    return [{ id: `route:${authors[0]}`, author: authors[0], coordinates: summaryPath }];
  }
  return authors.map((author) => ({
    id: `route:${author}`,
    author,
    coordinates: simplifyPath(byAuthor[author].sort(byTime).map(toCoord)),
  }));
}

/** 시작 시각 순 */
export function sortStays(stays: Stay[]): Stay[] {
  return [...stays].sort((a, b) => a.startedAt - b.startedAt);
}

export function stayDurationSec(stay: Pick<Stay, 'startedAt' | 'endedAt'>): number {
  return Math.max(0, Math.round((stay.endedAt - stay.startedAt) / 1000));
}

export const stayName = (stay: Stay) => stay.placeName ?? '머문 곳';

/** 머문 곳 마커: 장소 이름과 체류 시간 */
export function buildStayMarkers(stays: Stay[]): MapMarker[] {
  return sortStays(stays).map((s) => ({
    id: s.id,
    kind: 'stay',
    latitude: s.lat,
    longitude: s.lng,
    label: stayName(s),
    caption: formatDuration(stayDurationSec(s)),
  }));
}

/** 위치가 있는 사진만 지도에 핀으로 찍는다. 경로로 추정한 위치는 `estimated` */
export function buildPhotoMarkers(photos: DatePhoto[]): MapMarker[] {
  return photos.flatMap<MapMarker>((p) =>
    p.lat !== null && p.lng !== null
      ? [
          {
            id: p.id,
            kind: 'photo',
            latitude: p.lat,
            longitude: p.lng,
            thumbnailUri: p.uri,
            estimated: p.locationEstimated,
          },
        ]
      : [],
  );
}

/** 위치를 알 수 없는 사진 (지도에는 못 찍고 목록에서만 보인다) */
export function unlocatedPhotos(photos: DatePhoto[]): DatePhoto[] {
  return photos
    .filter((p) => p.lat === null || p.lng === null)
    .sort((a, b) => a.takenAt - b.takenAt);
}

/** 선택한 핀(묶음이면 여러 개)에 들어 있는 사진, 촬영 시각 순 */
export function photosOfSelection(selection: MapSelection, photos: DatePhoto[]): DatePhoto[] {
  const ids = new Set(selection.markers.filter((m) => m.kind === 'photo').map((m) => m.id));
  return photos.filter((p) => ids.has(p.id)).sort((a, b) => a.takenAt - b.takenAt);
}

/** 선택한 핀에 들어 있는 머문 곳 id */
export function staysOfSelection(selection: MapSelection): string[] {
  return selection.markers.filter((m) => m.kind === 'stay').map((m) => m.id);
}
