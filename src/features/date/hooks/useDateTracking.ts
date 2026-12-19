import { useEffect } from 'react';

import { repositories } from '@/data';
import type { DateSession, TrackPoint } from '@/types';
import { uid } from '@/lib/id';

import { getLocationSource } from '../location/devLocation';
import { stopBackgroundTracking } from '../location/backgroundSource';
import { ingestFixes } from '../location/ingest';
import { dropPending, flushPoints } from '../location/recorder';
import type { LocationFix } from '../location/types';
import { useDateDeviceStore, useLiveTrack } from '../store';

/** 이만큼 점이 기록될 때마다 서버로 보낸다 */
const FLUSH_EVERY = 5;

const toTrackPoint = (fix: LocationFix): TrackPoint => ({
  clientPointId: uid(),
  ...fix,
  author: 'me',
});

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
    let sinceFlush = 0;

    void (async () => {
      // 앱을 껐다 켠 경우를 위해 이미 올린 경로를 먼저 불러온다
      let initial: TrackPoint[] = [];
      try {
        initial = (await repositories.date.getDetail(sessionId)).tracks;
      } catch {
        // 못 불러와도 새로 받은 점부터 이어서 기록
      }
      if (cancelled) return;
      const live = useLiveTrack.getState();
      if (live.sessionId !== sessionId) live.start(sessionId, initial);

      try {
        const { source, background } = await getLocationSource();
        const onFix = (fix: LocationFix) => {
          useLiveTrack.getState().add(toTrackPoint(fix));
          sinceFlush += 1;
          if (sinceFlush >= FLUSH_EVERY) {
            sinceFlush = 0;
            void flushPoints();
          }
        };
        const unsubscribe = await source.subscribe(async (fix) => {
          if (source.ingests) return onFix(fix);
          // 받은 그대로 오는 소스는 여기서 걸러서 기기에 쌓는다
          const accepted = await ingestFixes(sessionId, [fix]);
          accepted.forEach(onFix);
        }, sessionId);
        if (cancelled) unsubscribe();
        else stop = unsubscribe;
        useLiveTrack.getState().setStatus({ error: null, background });
      } catch {
        useLiveTrack.getState().setStatus({ error: '위치를 가져오지 못했어요', background: false });
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
      void flushPoints();
    };
  }, [tracking, sessionId]);

  // 기록 중이 아닌데 추적이 남아 있으면 멈춘다 (데이트가 끝났거나, 앱이 꺼진 사이 끝난 경우)
  useEffect(() => {
    if (!hydrated || active === undefined || tracking) return;
    void stopBackgroundTracking();
  }, [hydrated, active, tracking]);

  // 이 기기가 합류한 데이트가 끝났으면 정리
  useEffect(() => {
    if (!hydrated || active === undefined) return;
    if (joinedId && (!active || active.id !== joinedId)) {
      void dropPending(joinedId);
      useDateDeviceStore.getState().leave();
      useLiveTrack.getState().clear();
    }
  }, [active, joinedId, hydrated]);
}
