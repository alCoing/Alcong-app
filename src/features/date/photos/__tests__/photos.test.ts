import { MINUTE } from '@/lib/clock';

import { clientIdOf, fallbackAssetId, photoClientId } from '../clientId';
import { parseExifDate, parseExifLocation } from '../exif';
import { toPickedMeta } from '../picked';
import { prepareDatePhoto } from '../prepare';
import {
  allSelected,
  deselectAll,
  isSelected,
  NONE_DESELECTED,
  selectedOf,
  toggle,
} from '../selection';
import type { PhotoSource } from '../types';
import { uploadInBatches } from '../uploadBatches';
import { filterByRange, inRange } from '../window';

describe('시간대 필터', () => {
  const range = { from: 1000, to: 2000 };
  it('양 끝을 포함해서 안쪽만 남긴다', () => {
    expect(inRange(1000, range)).toBe(true);
    expect(inRange(2000, range)).toBe(true);
    expect(inRange(999, range)).toBe(false);
    expect(inRange(2001, range)).toBe(false);
    expect(filterByRange([{ takenAt: 500 }, { takenAt: 1500 }, { takenAt: 2500 }], range)).toEqual([
      { takenAt: 1500 },
    ]);
  });
});

describe('clientId', () => {
  it('같은 사진은 항상 같은 ID, 다른 사진은 다른 ID', () => {
    expect(photoClientId('A/L0/001')).toBe(photoClientId('A/L0/001'));
    expect(photoClientId('A')).not.toBe(photoClientId('B'));
    expect(clientIdOf({ assetId: 'A' })).toBe(photoClientId('A'));
  });

  it('선택기가 asset id를 안 줘도 파일 정보로 안정적인 ID를 만든다', () => {
    const a = fallbackAssetId({ fileName: 'a.jpg', fileSize: 10, takenAt: 5 });
    expect(a).toBe(fallbackAssetId({ fileName: 'a.jpg', fileSize: 10, takenAt: 5 }));
    expect(a).not.toBe(fallbackAssetId({ fileName: 'a.jpg', fileSize: 11, takenAt: 5 }));
  });
});

describe('선택 상태', () => {
  const ids = ['a', 'b', 'c'];
  it('기본은 전체 선택이고 해제한 것만 기억한다', () => {
    expect(selectedOf(ids, (x) => x, NONE_DESELECTED)).toEqual(ids);
    const d = toggle(NONE_DESELECTED, 'b');
    expect(isSelected(d, 'b')).toBe(false);
    expect(selectedOf(ids, (x) => x, d)).toEqual(['a', 'c']);
  });

  it('다시 누르면 선택으로 돌아오고, 원래 상태는 바뀌지 않는다', () => {
    const d1 = toggle(NONE_DESELECTED, 'a');
    const d2 = toggle(d1, 'a');
    expect(d1.has('a')).toBe(true);
    expect(d2.has('a')).toBe(false);
    expect(NONE_DESELECTED.size).toBe(0);
  });

  it('나중에 불러온 사진은 자동으로 선택돼 있다', () => {
    const d = toggle(NONE_DESELECTED, 'a');
    expect(selectedOf([...ids, 'd'], (x) => x, d)).toEqual(['b', 'c', 'd']);
  });

  it('전체 해제와 전체 선택 여부', () => {
    expect(allSelected(ids, NONE_DESELECTED)).toBe(true);
    expect(allSelected(ids, deselectAll(ids))).toBe(false);
    expect(allSelected([], NONE_DESELECTED)).toBe(false);
  });
});

describe('EXIF 읽기', () => {
  it('촬영 시각: 평평한 형태와 iOS 묶음 형태', () => {
    const t = new Date(2026, 11, 6, 10, 23, 11).getTime();
    expect(parseExifDate({ DateTimeOriginal: '2026:12:06 10:23:11' })).toBe(t);
    expect(parseExifDate({ '{Exif}': { DateTimeOriginal: '2026:12:06 10:23:11' } })).toBe(t);
    expect(parseExifDate({})).toBeNull();
    expect(parseExifDate({ DateTimeOriginal: 'garbage' })).toBeNull();
    expect(parseExifDate(null)).toBeNull();
  });

  it('위치: 남반구·서경은 방향으로 부호를 맞추고, 0,0과 범위 밖은 버린다', () => {
    expect(parseExifLocation({ GPSLatitude: 37.5, GPSLongitude: 127 })).toEqual({
      lat: 37.5,
      lng: 127,
    });
    expect(
      parseExifLocation({
        '{GPS}': { Latitude: 33.8, LatitudeRef: 'S', Longitude: 151.2, LongitudeRef: 'W' },
      }),
    ).toEqual({ lat: -33.8, lng: -151.2 });
    expect(parseExifLocation({ GPSLatitude: 0, GPSLongitude: 0 })).toBeNull();
    expect(parseExifLocation({ GPSLatitude: 95, GPSLongitude: 10 })).toBeNull();
    expect(parseExifLocation({ GPSLatitude: 37 })).toBeNull();
  });

  it('직접 고른 사진: 시각이 없으면 제외(null), 있으면 asset id로 ID를 만든다', () => {
    expect(toPickedMeta({ uri: 'file://a.jpg', exif: {} })).toBeNull();
    const m = toPickedMeta({
      uri: 'file://a.jpg',
      assetId: '42',
      exif: { DateTimeOriginal: '2026:12:06 10:00:00', GPSLatitude: 37, GPSLongitude: 127 },
    });
    expect(m).toMatchObject({ assetId: '42', location: { lat: 37, lng: 127 } });
  });
});

describe('등록 입력 만들기', () => {
  const T0 = new Date(2026, 11, 6, 10).getTime();
  const track = [
    { lat: 37, lng: 127, recordedAt: T0 },
    { lat: 38, lng: 128, recordedAt: T0 + 10 * MINUTE },
  ];
  const source = (location: { lat: number; lng: number } | null): PhotoSource => ({
    count: async () => 0,
    list: async () => ({ items: [], endCursor: null, hasNextPage: false }),
    readDetail: async () => ({ location, localUri: 'file://local.jpg' }),
  });
  const upload = async (uri: string) => `up:${uri}`;

  it('사진 자체의 위치가 있으면 그대로, 추정 표시 없음', async () => {
    const r = await prepareDatePhoto(
      { assetId: 'A', uri: 'ph://A', takenAt: T0 + 5 * MINUTE },
      { source: source({ lat: 1, lng: 2 }), track, upload },
    );
    expect(r).toMatchObject({
      lat: 1,
      lng: 2,
      locationEstimated: false,
      clientId: photoClientId('A'),
      uri: 'up:file://local.jpg',
    });
  });

  it('위치가 없으면 경로로 추정하고 추정으로 표시한다', async () => {
    const r = await prepareDatePhoto(
      { assetId: 'B', uri: 'ph://B', takenAt: T0 + 5 * MINUTE },
      { source: source(null), track, upload },
    );
    expect(r.locationEstimated).toBe(true);
    expect(r.lat).toBeCloseTo(37.5);
  });

  it('추정도 못 하면 위치 없음', async () => {
    const r = await prepareDatePhoto(
      { assetId: 'C', uri: 'ph://C', takenAt: T0 + 5 * MINUTE },
      { source: source(null), track: [], upload },
    );
    expect(r).toMatchObject({ lat: null, lng: null, locationEstimated: false });
  });

  it('이미 위치를 아는 사진(직접 고른 사진)은 다시 읽지 않는다', async () => {
    const readDetail = jest.fn();
    const r = await prepareDatePhoto(
      { assetId: 'D', uri: 'file://d', takenAt: T0, location: { lat: 5, lng: 6 } },
      { source: { ...source(null), readDetail }, track, upload },
    );
    expect(readDetail).not.toHaveBeenCalled();
    expect(r).toMatchObject({ lat: 5, lng: 6 });
  });
});

describe('묶음 업로드', () => {
  it('묶음 단위로 보내고 진행률을 알린다', async () => {
    const sent: number[][] = [];
    const progress: number[] = [];
    const r = await uploadInBatches([1, 2, 3, 4, 5], {
      batchSize: 2,
      send: async (b) => void sent.push(b),
      onProgress: (n) => progress.push(n),
    });
    expect(sent).toEqual([[1, 2], [3, 4], [5]]);
    expect(progress).toEqual([0, 2, 4, 5]);
    expect(r.failed).toEqual([]);
  });

  it('묶음이 실패하면 장별로 다시 해서 문제 있는 사진만 실패로 남긴다', async () => {
    const r = await uploadInBatches([1, 2, 3], {
      batchSize: 3,
      send: async (b) => {
        if (b.includes(2)) throw new Error('bad');
      },
    });
    expect(r.failed).toEqual([2]);
  });

  it('다시 시도하면 실패했던 것만 보낸다', async () => {
    let attempt = 0;
    const send = async (b: number[]) => {
      if (attempt === 0 && b.includes(3)) throw new Error('network');
    };
    const first = await uploadInBatches([1, 2, 3], { batchSize: 1, send });
    expect(first.failed).toEqual([3]);
    attempt = 1;
    const second = await uploadInBatches(first.failed, { batchSize: 1, send });
    expect(second.failed).toEqual([]);
  });
});
