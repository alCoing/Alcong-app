import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { now } from '@/lib/clock';

/**
 * 지금 시각을 주기적으로 다시 읽습니다 (남은 시간, 만료 카운트다운).
 * 앱이 다시 앞으로 오면 바로 다시 계산합니다.
 */
export function useNow(intervalMs = 60 * 1000): number {
  const [t, setT] = useState(now);

  useEffect(() => {
    const tick = () => setT(now());
    const id = setInterval(tick, intervalMs);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && tick());
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [intervalMs]);

  return t;
}
