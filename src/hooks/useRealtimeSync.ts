import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { realtime } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import type { RealtimeEventType } from '@/data/realtime';
import type { PresenceState } from '@/types';

/** 이벤트별로 다시 불러올 쿼리 */
const INVALIDATE: Partial<Record<RealtimeEventType, readonly (readonly string[])[]>> = {
  'couple.connected': [queryKeys.couple, queryKeys.invite],
  'couple.updated': [queryKeys.couple],
  'message.new': [queryKeys.messages],
  'message.read': [queryKeys.messages],
  'mood.updated': [queryKeys.mood],
  'notification.new': [queryKeys.notifications],
  'date.started': [queryKeys.dates],
  'date.ended': [queryKeys.dates],
  'date.summary': [queryKeys.dates],
  'date.photoAdded': [queryKeys.dates],
  'notebook.updated': [queryKeys.notebook],
  // 빈 키는 모든 쿼리와 맞음
  resync: [[]],
};

/**
 * 실시간 이벤트를 받아 react-query 캐시를 갱신합니다. 루트 레이아웃에서 한 번 씁니다.
 * 접속 상태처럼 자주 오는 이벤트는 각 화면에서 직접 구독합니다.
 */
export function useRealtimeSync() {
  const qc = useQueryClient();

  useEffect(() => {
    const offs = (Object.keys(INVALIDATE) as RealtimeEventType[]).map((type) =>
      realtime.subscribe(type, () => {
        INVALIDATE[type]?.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
      }),
    );
    return () => offs.forEach((off) => off());
  }, [qc]);
}

/** 상대 접속 상태 */
export function usePartnerPresence(): PresenceState {
  const [presence, setPresence] = useState(() => realtime.getPartnerPresence());
  useEffect(() => realtime.subscribe('presence', (e) => setPresence(e.partner)), []);
  return presence;
}
