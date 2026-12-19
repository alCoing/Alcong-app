/**
 * 아직 서버로 못 보낸 위치 포인트를 기기에 쌓아 두는 저장소 (append-only).
 * 백그라운드 태스크와 화면이 동시에 쓸 수 있어서, 읽고-고치고-쓰는 대신 쓸 때마다 새 키(조각)를 만든다.
 * 키: `alcong.points.<sessionId>.<조각 id>`. 보낸 뒤에는 그 조각만 지운다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { UploadPoint } from '@/data/repositories';

const PREFIX = 'alcong.points.';

export interface Chunk {
  key: string;
  sessionId: string;
  points: UploadPoint[];
}

let seq = 0;

/** 조각 id: 시각이 앞이라 키를 정렬하면 쌓은 순서가 된다 */
function chunkKey(sessionId: string, at: number) {
  seq = (seq + 1) % 1_000_000;
  return `${PREFIX}${sessionId}.${String(at).padStart(15, '0')}-${String(seq).padStart(6, '0')}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function appendPoints(sessionId: string, points: UploadPoint[], at = Date.now()) {
  if (points.length === 0) return;
  await AsyncStorage.setItem(chunkKey(sessionId, at), JSON.stringify(points));
}

/** 쌓은 순서대로. `sessionId`를 주면 그 데이트 것만 */
export async function listChunks(sessionId?: string): Promise<Chunk[]> {
  const prefix = sessionId ? `${PREFIX}${sessionId}.` : PREFIX;
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(prefix)).sort();
  if (keys.length === 0) return [];
  const rows = await AsyncStorage.multiGet(keys);
  const out: Chunk[] = [];
  for (const [key, raw] of rows) {
    if (!raw) continue;
    try {
      out.push({
        key,
        sessionId: key.slice(PREFIX.length, key.indexOf('.', PREFIX.length)),
        points: JSON.parse(raw) as UploadPoint[],
      });
    } catch {
      // 깨진 조각은 버린다 (읽을 수 없어서 영영 못 보냄)
      await AsyncStorage.removeItem(key);
    }
  }
  return out;
}

export async function removeChunks(keys: string[]) {
  if (keys.length > 0) await AsyncStorage.multiRemove(keys);
}

export async function clearSession(sessionId: string) {
  await removeChunks((await listChunks(sessionId)).map((c) => c.key));
}
