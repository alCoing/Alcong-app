import type { DateDetail, DatePhoto, DateSession, Stay, TrackPoint, Who } from '@/types';

export const T0 = new Date(2026, 11, 5, 14, 0, 0).getTime();
export const min = (n: number) => T0 + n * 60_000;

export function session(over: Partial<DateSession> = {}): DateSession {
  return {
    id: 'd1',
    status: 'ENDED',
    startedBy: 'me',
    startedAt: min(0),
    endedAt: min(180),
    summary: null,
    summaryState: 'ready',
    ...over,
  };
}

export function stay(id: string, startMin: number, endMin: number, lat: number, lng: number): Stay {
  return { id, placeName: `장소 ${id}`, lat, lng, startedAt: min(startMin), endedAt: min(endMin) };
}

export function photo(id: string, atMin: number, over: Partial<DatePhoto> = {}): DatePhoto {
  return {
    id,
    uri: `file://${id}.jpg`,
    takenAt: min(atMin),
    lat: 37.5,
    lng: 127,
    locationEstimated: false,
    author: 'me',
    clientId: `c-${id}`,
    ...over,
  };
}

export function track(
  id: string,
  atMin: number,
  lat: number,
  lng: number,
  author: Who = 'me',
): TrackPoint {
  return {
    clientPointId: id,
    lat,
    lng,
    accuracy: 5,
    speed: null,
    recordedAt: min(atMin),
    author,
  };
}

export function detail(over: Partial<DateDetail> = {}): DateDetail {
  return { session: session(), tracks: [], stays: [], photos: [], ...over };
}
