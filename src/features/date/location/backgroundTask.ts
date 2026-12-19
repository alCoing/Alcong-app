/**
 * 백그라운드 위치 태스크 등록. 모듈 최상위에서 `defineTask`를 불러야 앱이 꺼진 뒤 깨어나도 태스크를 찾는다.
 * 그래서 이 파일을 루트 레이아웃(`src/app/_layout.tsx`) 맨 위에서 import한다.
 */
import * as TaskManager from 'expo-task-manager';

import { LOCATION_TASK_NAME } from './constants';
import { handleTaskLocations, type TaskLocation } from './taskHandler';

TaskManager.defineTask<{ locations: TaskLocation[] }>(
  LOCATION_TASK_NAME,
  async ({ data, error }) => {
    if (error || !data?.locations) return;
    try {
      await handleTaskLocations(data.locations);
    } catch (e) {
      // 태스크에서 던지면 이후 업데이트가 멈출 수 있어서 삼킨다
      console.warn('[date] 백그라운드 위치 저장 실패', e);
    }
  },
);
