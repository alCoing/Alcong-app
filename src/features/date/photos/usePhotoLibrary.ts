import { useCallback, useEffect, useRef, useState } from 'react';

import { clientIdOf } from './clientId';
import { getPhotoSource } from './devSource';
import type { PhotoMeta, TimeRange } from './types';

const PAGE_SIZE = 60;

/**
 * 시간대 안의 사진을 쪽 단위로 불러온다. 첫 쪽이 오면 바로 보여 주고, 나머지 쪽은 이어서 불러온다
 * (사진이 수백 장이어도 첫 화면이 빨리 뜨고, 개수가 곧 정확해진다).
 * `enabled`가 false면 읽지 않는다 (권한 확인 전).
 */
export function usePhotoLibrary(range: TimeRange | null, enabled: boolean) {
  const [items, setItems] = useState<PhotoMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const run = useRef(0);
  const from = range?.from;
  const to = range?.to;

  const load = useCallback(async () => {
    if (!enabled || from === undefined || to === undefined) return;
    const id = ++run.current;
    const alive = () => run.current === id;
    setLoading(true);
    setError(false);
    setItems([]);
    const source = getPhotoSource();
    let after: string | null = null;
    try {
      for (;;) {
        const page = await source.list({ from, to }, { first: PAGE_SIZE, after });
        if (!alive()) return;
        setItems((prev) => dedupe([...prev, ...page.items]));
        setLoading(false);
        if (!page.hasNextPage || !page.endCursor) break;
        after = page.endCursor;
        setLoadingMore(true);
      }
    } catch {
      if (alive()) setError(true);
    } finally {
      if (alive()) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [enabled, from, to]);

  useEffect(() => {
    // 시간대·권한이 정해지면 불러온다 (외부 사진 앱 → 상태 동기화)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const token = run;
    return () => {
      token.current++;
    };
  }, [load]);

  return { items, loading, loadingMore, error, reload: load };
}

const dedupe = (list: PhotoMeta[]) => {
  const seen = new Set<string>();
  return list.filter((m) => {
    const id = clientIdOf(m);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};
