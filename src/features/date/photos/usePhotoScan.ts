import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { photoWindow } from '@/lib/dateWindow';
import { now } from '@/lib/clock';
import type { DatePhoto } from '@/types';

import { canScanLibrary, type PhotoAccess } from './access';
import { getEffectivePhotoAccess, getPhotoSource } from './devSource';

/**
 * 데이트 시간대에 찍힌 사진이 사진 앱에 몇 장 있는지 센다 (가볍게 개수만).
 * 처음, 그리고 앱이 앞으로 돌아올 때마다 다시 세어서 데이트 중에 기본 카메라로 찍은 사진을 알아챈다.
 * 권한이 없으면 `count`는 null이다 (이 훅은 권한을 요청하지 않는다).
 */
export function usePhotoScan(session: { startedAt: number; endedAt: number | null } | null) {
  const startedAt = session?.startedAt;
  const endedAt = session?.endedAt ?? null;
  const [count, setCount] = useState<number | null>(null);
  const [access, setAccess] = useState<PhotoAccess | null>(null);
  /** 새로 찾은 사진이 있으면 그때의 총 개수. 마스코트 안내를 닫으면 null */
  const [announced, setAnnounced] = useState<number | null>(null);
  const previous = useRef(0);

  const refresh = useCallback(async () => {
    if (startedAt === undefined) return;
    const a = await getEffectivePhotoAccess();
    setAccess(a);
    if (!canScanLibrary(a)) {
      setCount(null);
      return;
    }
    try {
      const n = await getPhotoSource().count(photoWindow(startedAt, endedAt, now()));
      if (n > previous.current) setAnnounced(n);
      previous.current = n;
      setCount(n);
    } catch {
      // 사진 앱을 못 읽어도 데이트는 계속된다. 개수만 비워 둔다
      setCount(null);
    }
  }, [startedAt, endedAt]);

  useEffect(() => {
    // 사진 앱(외부)을 읽어 상태에 반영한다
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') void refresh();
    });
    return () => sub.remove();
  }, [refresh]);

  return { count, access, announced, dismissAnnounce: () => setAnnounced(null), refresh };
}

/**
 * 진행 화면·요약에 보여 줄 사진 개수.
 * 내 사진은 사진 앱에서 센 값(올리기 전이라 서버에는 없음), 상대 사진은 올라온 것만 더한다.
 * 사진 권한이 없어 못 셌으면 올라온 사진 전부.
 */
export function countPhotos(libraryCount: number | null, uploaded: readonly DatePhoto[]): number {
  if (libraryCount === null) return uploaded.length;
  return libraryCount + uploaded.filter((p) => p.author === 'partner').length;
}
