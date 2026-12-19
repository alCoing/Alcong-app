/** 데이트 종료 요약 계산 (순수 함수). 서버 #26 규칙: 총 거리, 총 시간, 단순화한 경로 */
import { pathLengthMeters } from '@/lib/geo';
import { simplifyPath } from '@/lib/simplify';
import type { DateSummary, LatLng, TrackPoint } from '@/types';

const toCoord = (p: LatLng) => ({ latitude: p.lat, longitude: p.lng });

export function computeSummary(input: {
  /** 대표 트랙 (시간순) */
  track: LatLng[];
  startedAt: number;
  endedAt: number;
  stayCount: number;
  photoCount: number;
}): DateSummary {
  const coords = input.track.map(toCoord);
  const simplified = simplifyPath(coords);
  return {
    distanceM: Math.round(pathLengthMeters(coords)),
    durationSec: Math.max(0, Math.round((input.endedAt - input.startedAt) / 1000)),
    stayCount: input.stayCount,
    photoCount: input.photoCount,
    simplifiedPath: simplified.map((c) => ({ lat: c.latitude, lng: c.longitude })),
  };
}

/**
 * 두 사람의 트랙이 있을 때 대표 트랙: 포인트가 더 많은 사람 (서버 #26의 "대표 트랙 선택 규칙"을
 * 앱 목업에서는 이렇게 정함). 같으면 시작한 사람.
 */
export function pickRepresentativeTrack(
  points: TrackPoint[],
  startedBy: 'me' | 'partner',
): TrackPoint[] {
  const mine = points.filter((p) => p.author === 'me');
  const theirs = points.filter((p) => p.author === 'partner');
  const chosen =
    mine.length === theirs.length
      ? startedBy === 'me'
        ? mine
        : theirs
      : mine.length > theirs.length
        ? mine
        : theirs;
  return [...chosen].sort((a, b) => a.recordedAt - b.recordedAt);
}
