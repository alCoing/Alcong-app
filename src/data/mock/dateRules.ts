/**
 * 데이트 서버 규칙 흉내 (목업 전용): 종료 요약, 사진 위치 추정, 목록 항목.
 * 화면과 훅은 쓰지 말고 Repository 결과만 쓰세요.
 */
import { now } from '@/lib/clock';
import { PHOTO_MARGIN_MS } from '@/lib/dateWindow';
import { computeSummary, pickRepresentativeTrack } from '@/lib/dateSummary';
import { detectStays } from '@/lib/stay';
import type { DateListItem, DatePhoto, Stay, TrackPoint, Who } from '@/types';

import type { DateRecord } from './dateDb';
import { uid } from './id';

/** 세션 시간 앞뒤로 이만큼까지는 사진을 받음 (서버 #29의 "앞뒤 여유"를 목업에서 이렇게 정함) */
export { PHOTO_MARGIN_MS };
/** 정확도가 이보다 나쁜 포인트는 서버가 거름 (서버 #25 설정값 자리. 앱 수집 기준과 같게 50m) */
export const MAX_ACCURACY_M = 50;

/** 역지오코딩은 서버가 함. 목업은 가짜 이름을 붙임 */
export function fakePlaceName(index: number): string {
  return `근처 장소 ${index + 1}`;
}

/** takenAt에 가장 가까운 경로 포인트의 위치 */
export function estimateLocation(tracks: TrackPoint[], takenAt: number) {
  let best: TrackPoint | null = null;
  for (const p of tracks) {
    if (!best || Math.abs(p.recordedAt - takenAt) < Math.abs(best.recordedAt - takenAt)) best = p;
  }
  return best ? { lat: best.lat, lng: best.lng } : null;
}

/** 종료: 머문 곳과 요약을 계산해서 채운다 */
export function finalizeRecord(rec: DateRecord, endedAt = now()) {
  const { session } = rec;
  session.status = 'ENDED';
  session.endedAt = endedAt;
  const track = pickRepresentativeTrack(rec.tracks, session.startedBy);
  const stays: Stay[] = detectStays(track).map((s, i) => ({
    id: uid(),
    lat: s.lat,
    lng: s.lng,
    placeName: fakePlaceName(i),
    startedAt: s.startedAt,
    endedAt: s.endedAt,
  }));
  rec.stays = stays;
  session.summary = computeSummary({
    track,
    startedAt: session.startedAt,
    endedAt,
    stayCount: stays.length,
    photoCount: rec.photos.length,
  });
  session.summaryState = 'ready';
}

export function toListItem(rec: DateRecord): DateListItem {
  const { session } = rec;
  const s = session.summary;
  return {
    id: session.id,
    status: session.status,
    startedAt: session.startedAt,
    endedAt: session.endedAt,
    coverPhoto: rec.photos[0]?.uri ?? null,
    placeNames: rec.stays
      .map((x) => x.placeName)
      .filter((n): n is string => !!n)
      .slice(0, 3),
    distanceM: s?.distanceM ?? 0,
    durationSec: s?.durationSec ?? 0,
    photoCount: rec.photos.length,
  };
}

export function newPhoto(
  rec: DateRecord,
  input: {
    uri: string;
    takenAt: number;
    lat: number | null;
    lng: number | null;
    clientId: string;
    locationEstimated?: boolean;
  },
  author: Who,
): DatePhoto {
  let { lat, lng } = input;
  // 앱이 이미 경로로 추정해서 보낸 위치도 추정값으로 표시한다
  let locationEstimated = !!input.locationEstimated && lat !== null && lng !== null;
  if (lat === null || lng === null) {
    const est = estimateLocation(rec.tracks, input.takenAt);
    lat = est?.lat ?? null;
    lng = est?.lng ?? null;
    locationEstimated = !!est;
  }
  return {
    id: uid(),
    uri: input.uri,
    takenAt: input.takenAt,
    lat,
    lng,
    locationEstimated,
    author,
    clientId: input.clientId,
  };
}
