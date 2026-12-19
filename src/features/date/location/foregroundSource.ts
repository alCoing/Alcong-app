import * as Location from 'expo-location';

import { TRACKING } from './constants';
import type { LocationSource } from './types';

/**
 * 앱이 켜져 있는 동안 위치를 받는다 (`expo-location` watchPositionAsync).
 * 거리·시간 기준 값은 `constants.ts`에 있다.
 */
export const foregroundSource: LocationSource = {
  async subscribe(onFix) {
    const sub = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        distanceInterval: TRACKING.distanceIntervalM,
        timeInterval: TRACKING.timeIntervalMs,
      },
      (loc) =>
        onFix({
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
          accuracy: loc.coords.accuracy,
          speed: loc.coords.speed != null && loc.coords.speed >= 0 ? loc.coords.speed : null,
          recordedAt: loc.timestamp,
        }),
    );
    return () => sub.remove();
  },
};
