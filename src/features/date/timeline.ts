/**
 * 데이트 하루를 시간순(장소 → 사진 → 장소)으로 늘어놓는 순수 함수.
 * 화면과 지도 SDK에 의존하지 않아서 단위 테스트로 확인한다.
 *
 * - 머문 곳 안에서 찍은 사진은 그 장소 카드 바로 뒤에 한 묶음으로 붙는다.
 * - 이동 중에 찍은 사진(어느 머문 곳 시간에도 안 들어가는 사진)은 앞뒤 장소 사이(또는 맨 앞·맨 뒤)에 묶는다.
 * - 머문 곳이 하나도 없으면 사진을 한 묶음으로 보여 준다.
 * - 위치가 없는 사진도 시간으로만 자리를 잡는다.
 */
import { pathLengthMeters, distanceMeters } from '@/lib/geo';
import { pickRepresentativeTrack } from '@/lib/dateSummary';
import type { DateDetail, DatePhoto, Stay, Timestamp, TrackPoint } from '@/types';

import { sortStays, stayDurationSec, stayName } from './mapData';

export type StayItem = {
  type: 'stay';
  id: string;
  stay: Stay;
  name: string;
  startedAt: Timestamp;
  endedAt: Timestamp;
  durationSec: number;
};

/** 두 머문 곳 사이의 이동 구간 */
export type MoveItem = {
  type: 'move';
  id: string;
  fromId: string;
  toId: string;
  distanceM: number;
  durationSec: number;
  startedAt: Timestamp;
  endedAt: Timestamp;
};

export type PhotosItem = {
  type: 'photos';
  id: string;
  photos: DatePhoto[];
  startedAt: Timestamp;
  endedAt: Timestamp;
  /** stay: 머문 곳 안에서 찍음 / move: 이동 중이거나 장소를 모르는 구간에서 찍음 */
  during: 'stay' | 'move';
  /** 머문 곳 안이면 그 장소 id */
  stayId: string | null;
};

export type TimelineItem = StayItem | MoveItem | PhotosItem;

const byTakenAt = (a: DatePhoto, b: DatePhoto) => a.takenAt - b.takenAt || a.id.localeCompare(b.id);

function photosItem(
  id: string,
  photos: DatePhoto[],
  during: PhotosItem['during'],
  stayId: string | null,
): PhotosItem[] {
  if (photos.length === 0) return [];
  return [
    {
      type: 'photos',
      id,
      photos,
      startedAt: photos[0].takenAt,
      endedAt: photos[photos.length - 1].takenAt,
      during,
      stayId,
    },
  ];
}

/** 두 머문 곳 사이를 걸은 거리: 그 사이의 경로 포인트가 있으면 경로 길이, 없으면 직선 거리 */
function moveDistance(a: Stay, b: Stay, track: TrackPoint[]): number {
  const between = track.filter((p) => p.recordedAt >= a.endedAt && p.recordedAt <= b.startedAt);
  if (between.length >= 2) {
    return pathLengthMeters(between.map((p) => ({ latitude: p.lat, longitude: p.lng })));
  }
  return distanceMeters(
    { latitude: a.lat, longitude: a.lng },
    { latitude: b.lat, longitude: b.lng },
  );
}

export function buildTimeline(detail: DateDetail): TimelineItem[] {
  const stays = sortStays(detail.stays);
  const photos = [...detail.photos].sort(byTakenAt);

  if (stays.length === 0) return photosItem('photos:all', photos, 'move', null);

  const track = pickRepresentativeTrack(detail.tracks, detail.session.startedBy);

  // 머문 곳 안(시작~끝 포함)에서 찍은 사진은 그 장소에, 나머지는 "지난 머문 곳 수"로 구간을 나눈다
  const inStay: DatePhoto[][] = stays.map(() => []);
  const inGap: DatePhoto[][] = Array.from({ length: stays.length + 1 }, () => []);
  for (const p of photos) {
    const at = stays.findIndex((s) => p.takenAt >= s.startedAt && p.takenAt <= s.endedAt);
    if (at >= 0) inStay[at].push(p);
    else inGap[stays.filter((s) => s.endedAt < p.takenAt).length].push(p);
  }

  const items: TimelineItem[] = [...photosItem('photos:gap:0', inGap[0], 'move', null)];
  stays.forEach((s, i) => {
    items.push({
      type: 'stay',
      id: `stay:${s.id}`,
      stay: s,
      name: stayName(s),
      startedAt: s.startedAt,
      endedAt: s.endedAt,
      durationSec: stayDurationSec(s),
    });
    items.push(...photosItem(`photos:stay:${s.id}`, inStay[i], 'stay', s.id));

    const next = stays[i + 1];
    if (next) {
      items.push({
        type: 'move',
        id: `move:${s.id}:${next.id}`,
        fromId: s.id,
        toId: next.id,
        distanceM: Math.round(moveDistance(s, next, track)),
        durationSec: Math.max(0, Math.round((next.startedAt - s.endedAt) / 1000)),
        startedAt: s.endedAt,
        endedAt: next.startedAt,
      });
    }
    items.push(...photosItem(`photos:gap:${i + 1}`, inGap[i + 1], 'move', null));
  });
  return items;
}

/** 상단 요약에 쓰는 숫자. 요약이 아직 없으면(진행 중, 계산 중) 가진 데이터로 계산한다 */
export function dateStats(detail: DateDetail, nowTs: Timestamp) {
  const { session, tracks, stays, photos } = detail;
  const summary = session.summary;
  const track = pickRepresentativeTrack(tracks, session.startedBy);
  return {
    distanceM:
      summary?.distanceM ??
      Math.round(pathLengthMeters(track.map((p) => ({ latitude: p.lat, longitude: p.lng })))),
    durationSec:
      summary?.durationSec ??
      Math.max(0, Math.round(((session.endedAt ?? nowTs) - session.startedAt) / 1000)),
    stayCount: summary?.stayCount ?? stays.length,
    photoCount: Math.max(summary?.photoCount ?? 0, photos.length),
  };
}

/** 사진 보기에서 넘길 하루 전체 사진 (촬영 시각 순) */
export function sortedPhotos(photos: DatePhoto[]): DatePhoto[] {
  return [...photos].sort(byTakenAt);
}
