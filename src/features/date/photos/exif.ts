import type { LatLng } from '@/types';

type Exif = Record<string, unknown> | null | undefined;

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : null;

/** iOS는 `{Exif}`·`{GPS}` 같은 묶음 안에, Android는 평평하게 들어 있어서 둘 다 찾는다 */
function pick(exif: Exif, group: string, key: string): unknown {
  if (!exif) return undefined;
  return (
    exif[key] ?? asRecord(exif[`{${group}}`])?.[key] ?? asRecord(exif[group])?.[key] ?? undefined
  );
}

/** "2026:12:06 10:23:11" (기기 시간대) → ms. 형식이 다르면 null */
export function parseExifDate(exif: Exif): number | null {
  const raw = pick(exif, 'Exif', 'DateTimeOriginal') ?? pick(exif, 'Exif', 'DateTimeDigitized');
  const fallback = raw ?? pick(exif, 'TIFF', 'DateTime');
  if (typeof fallback !== 'string') return null;
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(fallback.trim());
  if (!m) return null;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number);
  const t = new Date(y, mo - 1, d, h, mi, s).getTime();
  return Number.isNaN(t) ? null : t;
}

const toNumber = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** 위도·경도. 방향(N/S/E/W)이 있으면 S·W를 음수로. 둘 다 없으면 null */
export function parseExifLocation(exif: Exif): LatLng | null {
  const lat = toNumber(pick(exif, 'GPS', 'GPSLatitude') ?? pick(exif, 'GPS', 'Latitude'));
  const lng = toNumber(pick(exif, 'GPS', 'GPSLongitude') ?? pick(exif, 'GPS', 'Longitude'));
  if (lat === null || lng === null) return null;
  const latRef = pick(exif, 'GPS', 'GPSLatitudeRef') ?? pick(exif, 'GPS', 'LatitudeRef');
  const lngRef = pick(exif, 'GPS', 'GPSLongitudeRef') ?? pick(exif, 'GPS', 'LongitudeRef');
  const outLat = latRef === 'S' ? -Math.abs(lat) : lat;
  const outLng = lngRef === 'W' ? -Math.abs(lng) : lng;
  if (Math.abs(outLat) > 90 || Math.abs(outLng) > 180) return null;
  // 0,0은 위치가 없을 때 채워지는 값이라 버린다
  if (outLat === 0 && outLng === 0) return null;
  return { lat: outLat, lng: outLng };
}
