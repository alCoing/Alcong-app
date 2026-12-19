/**
 * 지난 데이트 샘플. 서울 근교 좌표로 경로·머문 곳·사진을 미리 채워서
 * 목록·지도·수첩 화면이 바로 쓸 수 있게 합니다 (개발자 패널 "샘플로 시작").
 * 사진은 한 픽셀 색 이미지(data URI)라 용량이 거의 없고, `contentFit="cover"`로 색 블록처럼 보입니다.
 */
import { DAY, MINUTE } from '@/lib/clock';
import { distanceMeters } from '@/lib/geo';
import type { DatePhoto, TrackPoint, Who } from '@/types';

import type { DateRecord } from './dateDb';
import { finalizeRecord } from './dateRules';

const COLOR_BLOCKS = [
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4su0QAAUOAm1lDhquAAAAAElFTkSuQmCC',
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP49mAWAAVAAnGZREITAAAAAElFTkSuQmCC',
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPYfnMFAASDAjkbTS5nAAAAAElFTkSuQmCC',
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPYeu0dAAS9AnoOVXW6AAAAAElFTkSuQmCC',
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4fnIFAAUjAmk1ZMyBAAAAAElFTkSuQmCC',
];

/** 목업에서 사진 자리를 채울 색 블록 (순서대로 돌려 씀) */
export const placeholderPhoto = (i: number) => COLOR_BLOCKS[i % COLOR_BLOCKS.length];

interface Spot {
  name: string;
  lat: number;
  lng: number;
  /** 머문 시간 (분) */
  stayMin: number;
  /** 이 장소에서 찍은 사진 수 */
  photos: number;
}

interface SeedDate {
  /** 오늘로부터 며칠 전 */
  daysAgo: number;
  /** 시작 시각 (시) */
  hour: number;
  startedBy: Who;
  spots: Spot[];
}

const SEEDS: SeedDate[] = [
  {
    daysAgo: 6,
    hour: 14,
    startedBy: 'me',
    spots: [
      { name: '성수동 카페거리', lat: 37.5446, lng: 127.0557, stayMin: 50, photos: 3 },
      { name: '서울숲', lat: 37.5444, lng: 127.0374, stayMin: 70, photos: 4 },
      { name: '왕십리 식당', lat: 37.5612, lng: 127.0371, stayMin: 60, photos: 2 },
    ],
  },
  {
    daysAgo: 21,
    hour: 11,
    startedBy: 'partner',
    spots: [
      { name: '한강공원 뚝섬', lat: 37.5313, lng: 127.0669, stayMin: 80, photos: 5 },
      { name: '건대입구 맛집', lat: 37.5404, lng: 127.0692, stayMin: 55, photos: 2 },
    ],
  },
  {
    daysAgo: 38,
    hour: 18,
    startedBy: 'me',
    spots: [
      { name: '홍대 놀이터', lat: 37.5563, lng: 126.9236, stayMin: 40, photos: 2 },
      { name: '연남동 파스타집', lat: 37.5622, lng: 126.9254, stayMin: 75, photos: 3 },
      { name: '경의선숲길', lat: 37.5605, lng: 126.9296, stayMin: 30, photos: 1 },
    ],
  },
  {
    daysAgo: 61,
    hour: 13,
    startedBy: 'partner',
    spots: [
      { name: '북촌 한옥마을', lat: 37.5826, lng: 126.9836, stayMin: 90, photos: 6 },
      { name: '삼청동 찻집', lat: 37.5851, lng: 126.9818, stayMin: 45, photos: 2 },
    ],
  },
  {
    daysAgo: 88,
    hour: 10,
    startedBy: 'me',
    spots: [
      { name: '남산 서울타워', lat: 37.5512, lng: 126.9882, stayMin: 100, photos: 5 },
      { name: '명동 칼국수', lat: 37.5636, lng: 126.9858, stayMin: 50, photos: 1 },
    ],
  },
  {
    daysAgo: 120,
    hour: 15,
    startedBy: 'me',
    spots: [
      { name: '판교 현대백화점', lat: 37.3927, lng: 127.1122, stayMin: 90, photos: 2 },
      { name: '판교 카페', lat: 37.3949, lng: 127.1108, stayMin: 60, photos: 3 },
    ],
  },
  {
    daysAgo: 150,
    hour: 12,
    startedBy: 'partner',
    spots: [
      { name: '수원 화성', lat: 37.2866, lng: 127.0119, stayMin: 120, photos: 6 },
      { name: '행궁동 카페', lat: 37.2811, lng: 127.0124, stayMin: 60, photos: 3 },
    ],
  },
];

const STEP_MS = MINUTE;

/** 두 장소 사이를 걷는 점 (30분 이내로 이동한다고 침, 직선) */
function walkPoints(from: Spot, to: Spot, startAt: number) {
  const meters = distanceMeters(
    { latitude: from.lat, longitude: from.lng },
    { latitude: to.lat, longitude: to.lng },
  );
  // 시속 5km로 걷는다고 보고 최소 5분, 최대 30분
  const minutes = Math.min(30, Math.max(5, Math.round(meters / 83)));
  const out: { lat: number; lng: number; at: number }[] = [];
  for (let m = 1; m <= minutes; m += 1) {
    const f = m / minutes;
    out.push({
      lat: from.lat + (to.lat - from.lat) * f,
      lng: from.lng + (to.lng - from.lng) * f,
      at: startAt + m * STEP_MS,
    });
  }
  return { points: out, minutes };
}

/** 시드는 난수를 쓰지 않아서 매번 같은 데이터가 나옵니다 */
function buildRecord(seed: SeedDate, index: number, today: number): DateRecord {
  const day = new Date(today - seed.daysAgo * DAY);
  day.setHours(seed.hour, 0, 0, 0);
  const startedAt = day.getTime();
  const author: Who = seed.startedBy;
  const tracks: TrackPoint[] = [];
  const photos: DatePhoto[] = [];
  let t = startedAt;
  let n = 0;
  const addPoint = (lat: number, lng: number, at: number) => {
    // 머무는 동안 GPS가 조금씩 흔들리는 정도 (약 10m 안쪽)
    const jitter = ((n % 5) - 2) * 0.00003;
    tracks.push({
      clientPointId: `seed-${index}-${n}`,
      lat: lat + jitter,
      lng: lng - jitter,
      accuracy: 8,
      speed: null,
      recordedAt: at,
      author,
    });
    n += 1;
  };

  seed.spots.forEach((spot, i) => {
    if (i > 0) {
      const walk = walkPoints(seed.spots[i - 1], spot, t);
      walk.points.forEach((p) => addPoint(p.lat, p.lng, p.at));
      t += walk.minutes * STEP_MS;
    }
    for (let m = 0; m <= spot.stayMin; m += 2) addPoint(spot.lat, spot.lng, t + m * STEP_MS);
    for (let k = 0; k < spot.photos; k += 1) {
      const takenAt = t + Math.round(((k + 1) / (spot.photos + 1)) * spot.stayMin) * STEP_MS;
      photos.push({
        id: `seed-photo-${index}-${photos.length}`,
        uri: placeholderPhoto(index + photos.length),
        takenAt,
        lat: spot.lat,
        lng: spot.lng,
        locationEstimated: false,
        author: k % 2 === 0 ? 'me' : 'partner',
        clientId: `seed-asset-${index}-${photos.length}`,
      });
    }
    t += spot.stayMin * STEP_MS;
  });

  const rec: DateRecord = {
    session: {
      id: `seed-date-${index}`,
      status: 'ACTIVE',
      startedBy: seed.startedBy,
      startedAt,
      endedAt: null,
      summary: null,
      summaryState: 'pending',
    },
    tracks,
    stays: [],
    photos,
  };
  finalizeRecord(rec, t + 10 * MINUTE);
  // 가짜 이름 대신 가장 가까운 샘플 장소 이름을 붙임
  for (const stay of rec.stays) {
    const near = seed.spots.find(
      (s) =>
        distanceMeters(
          { latitude: s.lat, longitude: s.lng },
          { latitude: stay.lat, longitude: stay.lng },
        ) < 150,
    );
    stay.placeName = near?.name ?? stay.placeName;
  }
  return rec;
}

/** 최근 몇 달치 지난 데이트 (모두 종료·요약 완료 상태) */
export function createSampleDates(today: number): DateRecord[] {
  return SEEDS.map((s, i) => buildRecord(s, i, today));
}
