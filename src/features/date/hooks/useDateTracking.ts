import { useEffect } from 'react';

import { repositories } from '@/data';
import type { DateSession } from '@/types';

import { getLocationSource } from '../location/devLocation';
import { dropPending, flushPoints, recordFix } from '../location/recorder';
import { useDateDeviceStore, useLiveTrack } from '../store';

/**
 * 진행 중인 데이트를 이 기기가 기록 중이면 위치를 받아 올린다. 루트에서 한 번만 쓴다 (`DateTracker`).
 * 데이트가 끝났거나(없거나) 이 기기가 합류하지 않았으면 멈춘다.
 */
export function useDateTracking(active: DateSession | null | undefined) {
  const joinedId = useDateDeviceStore((s) => s.joinedId);
  const hydrated = useDateDeviceStore((s) => s.hydrated);
  const sessionId = active?.id ?? null;
  const tracking = !!sessionId && hydrated && joinedId === sessionId;

  useEffect(() => {
    if (!tracking || !sessionId) return;
    let cancelled = false;
    let stop: (() => void) | null = null;
    const live = useLiveTrack.getState();

    // 앱을 껐다 켠 경우를 위해 이미 올린 경로를 먼저 불러온다
    void (async () => {
      let initial: Awaited<ReturnType<typeof repositories.date.getDetail>>['tracks'] = [];
      try {
        initial = (await repositories.date.getDetail(sessionId)).tracks;
      } catch {
        // 못 불러와도 새로 받은 점부터 이어서 기록
      }
      if (cancelled) return;
      if (live.sessionId !== sessionId) live.start(sessionId, initial);
      try {
        const unsubscribe = await getLocationSource().subscribe((fix) => {
          useLiveTrack.getState().add(recordFix(sessionId, fix));
        });
        if (cancelled) unsubscribe();
        else stop = unsubscribe;
        useLiveTrack.getState().setError(null);
      } catch {
        useLiveTrack.getState().setError('위치를 가져오지 못했어요');
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
      void flushPoints();
    };
  }, [tracking, sessionId]);

  // 이 기기가 합류한 데이트가 끝났으면 정리
  useEffect(() => {
    if (!hydrated || active === undefined) return;
    if (joinedId && (!active || active.id !== joinedId)) {
      dropPending(joinedId);
      useDateDeviceStore.getState().leave();
      useLiveTrack.getState().clear();
    }
  }, [active, joinedId, hydrated]);
}
