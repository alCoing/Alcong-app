import * as Location from 'expo-location';

import { FOREGROUND_NOTIFICATION, LOCATION_TASK_NAME, TRACKING } from './constants';
import { onTaskFixes } from './taskHandler';
import { clearTrackingState, readTrackingState, writeTrackingState } from './trackingState';
import type { LocationSource } from './types';

/** 백그라운드 추적을 켠다. 이미 켜져 있으면 옵션만 다시 적용된다 */
async function startTask() {
  await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
    accuracy: Location.Accuracy.Balanced,
    distanceInterval: TRACKING.distanceIntervalM,
    timeInterval: TRACKING.timeIntervalMs,
    // 달리기 앱과 달리 걷기·멈춤이 섞여서, 자동 일시정지는 끄고 멈춤은 머문 곳 감지로 처리한다
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: FOREGROUND_NOTIFICATION.title,
      notificationBody: FOREGROUND_NOTIFICATION.body,
      // 앱을 완전히 끄면 기록도 멈추는 게 아니라, 데이트가 끝날 때까지 이어간다
      killServiceOnDestroy: false,
    },
  });
}

/** 추적을 확실히 멈춘다. 켜져 있지 않아도 안전하다 */
export async function stopBackgroundTracking() {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
  } catch (e) {
    console.warn('[date] 백그라운드 위치 멈추기 실패', e);
  }
  await clearTrackingState();
}

/** 지금 추적 태스크가 돌고 있는지 */
export async function isBackgroundTrackingRunning() {
  try {
    return await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  } catch {
    return false;
  }
}

export const backgroundSource: LocationSource = {
  ingests: true,
  async subscribe(onFix, sessionId) {
    const state = await readTrackingState();
    // 같은 데이트를 이어서 기록하면 직전 점(샘플링 기준)을 그대로 둔다
    await writeTrackingState({
      sessionId,
      last: state?.sessionId === sessionId ? state.last : null,
    });
    await startTask();
    const off = onTaskFixes((fixes) => fixes.forEach(onFix));
    return () => {
      off();
      void stopBackgroundTracking();
    };
  },
};
