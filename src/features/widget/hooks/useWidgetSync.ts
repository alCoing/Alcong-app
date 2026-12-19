import { useEffect } from 'react';

import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useActiveDate, useRecentDates } from '@/features/date/hooks/useDates';
import { now } from '@/lib/clock';

import { clearWidgets, pushWidgets, widgetsSupported, type WidgetInput } from '../sync';

/** 위젯 값이 같으면 다시 쓰지 않음 (위젯 갱신 횟수를 아끼려고) */
let lastKey = '';

/** 위젯이 보여 줄 값의 원본 (커플, 최근 데이트, 진행 중인 데이트). 미리보기 화면도 같은 값을 씁니다 */
export function useWidgetSource(): WidgetInput {
  const { data: couple } = useCouple();
  const partnerName = usePartnerName();
  const { data: active } = useActiveDate();
  const { data: recentList } = useRecentDates(1);
  const recent = recentList?.[0];

  return {
    startedAt: couple?.startedAt ?? null,
    partnerName,
    recent: recent
      ? {
          startedAt: recent.startedAt,
          distanceM: recent.distanceM,
          durationSec: recent.durationSec,
          placeNames: recent.placeNames,
        }
      : null,
    activeStartedAt: active?.startedAt ?? null,
  };
}

/**
 * 커플 정보, 최근 데이트, 진행 중인 데이트가 바뀌면 위젯을 갱신합니다. 루트에서 앱 단계일 때 한 번 씁니다.
 * 실시간 이벤트가 쿼리를 갱신하므로, 쿼리 값만 보면 됩니다.
 */
export function useWidgetSync() {
  const input = useWidgetSource();
  const key = widgetsSupported ? JSON.stringify(input) : '';

  useEffect(() => {
    if (!widgetsSupported || key === lastKey) return;
    // 쿼리가 연달아 바뀌는 동안은 기다렸다가 한 번만
    const id = setTimeout(() => {
      lastKey = key;
      pushWidgets(JSON.parse(key) as WidgetInput, now()).catch((e) => {
        lastKey = '';
        if (__DEV__) console.warn('위젯 갱신 실패', e);
      });
    }, 800);
    return () => clearTimeout(id);
  }, [key]);
}

/** 루트에 두는 빈 컴포넌트 (조건부로 훅을 쓰려고) */
export function WidgetSync() {
  useWidgetSync();
  // 앱 단계를 벗어나면 (로그아웃, 연결 해제, 탈퇴) 위젯을 비움
  useEffect(
    () => () => {
      lastKey = '';
      clearWidgets().catch(() => {});
    },
    [],
  );
  return null;
}
