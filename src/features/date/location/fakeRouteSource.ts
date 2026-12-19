import { now } from '@/lib/clock';

import { createRouteWalker, DEMO_ROUTE } from './routeWalker';
import type { LocationSource } from './types';

/** 1초마다 25m씩 (시속 90km 정도로 빠르게 지나가서 에뮬레이터에서 금방 경로가 그려짐) */
const TICK_MS = 1000;
const STEP_M = 25;

export const fakeRouteSource: LocationSource = {
  async subscribe(onFix) {
    const next = createRouteWalker(DEMO_ROUTE, STEP_M);
    const emit = () => {
      const p = next();
      onFix({
        lat: p.lat,
        lng: p.lng,
        accuracy: 5,
        speed: STEP_M / (TICK_MS / 1000),
        recordedAt: now(),
      });
    };
    emit();
    const id = setInterval(emit, TICK_MS);
    return () => clearInterval(id);
  },
};
