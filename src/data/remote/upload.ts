import { api } from './http';
import { ApiError, NETWORK_ERROR } from './errors';
import type { ApiPresign } from './apiTypes';

export type UploadPurpose =
  'DRAWING' | 'DRAWING_MONO' | 'STROKES' | 'PHOTO' | 'PROFILE' | 'COUPLE_PHOTO';

export interface Uploaded {
  key: string;
  /** PNG일 때만 */
  width?: number;
  height?: number;
}

const DATA_URI = /^data:([^;,]+)(;base64)?,(.*)$/s;

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** base64 → 바이트. 개행·공백은 무시 */
export function base64ToBytes(input: string): Uint8Array {
  const clean = input.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = BASE64.indexOf(clean[i]);
    const b = BASE64.indexOf(clean[i + 1]);
    const c = i + 2 < clean.length ? BASE64.indexOf(clean[i + 2]) : -1;
    const d = i + 3 < clean.length ? BASE64.indexOf(clean[i + 3]) : -1;
    out[o++] = (a << 2) | (b >> 4);
    if (c >= 0) out[o++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) out[o++] = ((c & 3) << 6) | d;
  }
  return out.slice(0, o);
}

/** PNG 머리글(IHDR)에서 가로·세로를 읽음 */
export function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  const sig = [0x89, 0x50, 0x4e, 0x47];
  if (bytes.length < 24 || sig.some((v, i) => bytes[i] !== v)) return null;
  const u32 = (o: number) =>
    ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
  return { width: u32(16), height: u32(20) };
}

function contentTypeOf(uri: string): string {
  const ext = uri.split(/[?#]/)[0].split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'heic' || ext === 'heif') return 'image/heic';
  return 'image/jpeg';
}

interface Payload {
  body: Uint8Array | Blob;
  contentType: string;
  size: { width: number; height: number } | null;
}

async function readPayload(uri: string): Promise<Payload> {
  const m = DATA_URI.exec(uri);
  if (m) {
    const bytes = m[2] ? base64ToBytes(m[3]) : new TextEncoder().encode(decodeURIComponent(m[3]));
    return { body: bytes, contentType: m[1], size: pngSize(bytes) };
  }
  // file:// 등 기기 안 파일
  const blob = await (await fetch(uri)).blob();
  return { body: blob, contentType: blob.type || contentTypeOf(uri), size: null };
}

/**
 * 이미지 한 장을 올림: 올릴 주소를 받고(presign) → PUT.
 * `uri`는 data URI(캔버스 PNG)나 기기 안 파일 주소.
 */
export async function uploadImage(uri: string, purpose: UploadPurpose): Promise<Uploaded> {
  const { body, contentType, size } = await readPayload(uri);
  const { key, uploadUrl } = await api.post<ApiPresign>('/uploads/presign', {
    purpose,
    contentType,
  });
  let res: Response;
  try {
    res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: body as BodyInit,
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR, '이미지를 올리지 못했어요');
  }
  if (!res.ok) throw new ApiError(res.status, 'UPLOAD_FAILED', '이미지를 올리지 못했어요');
  return { key, ...(size ?? {}) };
}
