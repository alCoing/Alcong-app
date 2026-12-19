import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import { useBeginDate } from '../hooks/useDateFlow';
import {
  ensureLocationPermission,
  getLocationAccess,
  type LocationAccess,
} from '../location/permissions';
import { choicesFor, decideAfterRequest, decideStartStep, type GuideView } from './decide';
import { useLocationConsentStore } from './store';

/**
 * 위치 권한 안내 화면의 흐름: 첫 안내 → 시스템 권한 요청 → 결과에 따라 다시 안내하거나 데이트 시작.
 * 설정 앱에 다녀오면(앱이 다시 앞으로 오면) 권한을 다시 읽어서 바뀐 대로 이어 간다.
 */
export function useLocationPermissionFlow() {
  const { begin } = useBeginDate();
  const [view, setView] = useState<GuideView>('intro');
  const [busy, setBusy] = useState(false);
  const started = useRef(false);

  const finish = async () => {
    if (started.current) return;
    started.current = true;
    await begin('replace');
    // 시작에 실패하면 다시 누를 수 있게 푼다
    started.current = false;
  };

  const apply = async (access: LocationAccess) => {
    const next = decideAfterRequest(access);
    if (next.kind === 'start') await finish();
    else setView(next.view);
  };

  // 효과가 다시 돌지 않도록, 효과 안에서는 항상 최신 함수를 ref로 부른다 (begin이 렌더마다 새로 만들어짐)
  const latest = useRef({ finish, apply });
  useEffect(() => {
    latest.current = { finish, apply };
  });

  // 들어오자마자: 약관 동의가 없으면 약관으로, 이미 다 허용돼 있으면 안내 없이 시작
  useEffect(() => {
    let alive = true;
    void (async () => {
      const consent = useLocationConsentStore;
      if (!consent.persist.hasHydrated()) await consent.persist.rehydrate();
      const { termsAgreedAt, foregroundOnlyChosen } = consent.getState();
      const access = await getLocationAccess();
      if (!alive) return;
      const step = decideStartStep({
        termsAgreed: termsAgreedAt !== null,
        access,
        foregroundOnlyChosen,
      });
      if (step === 'terms') router.replace('/permissions/location-terms');
      else if (step === 'ready') await latest.current.finish();
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 설정 앱에서 돌아왔을 때 바뀐 권한을 반영
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || view === 'intro') return;
      void getLocationAccess().then((a) => latest.current.apply(a));
    });
    return () => sub.remove();
  }, [view]);

  /** "동의하고 계속"·"다시 허용하기": 시스템 권한 팝업 */
  const request = async () => {
    setBusy(true);
    try {
      await apply(await ensureLocationPermission());
    } finally {
      setBusy(false);
    }
  };

  const openSettings = () => void Linking.openSettings();

  /** "그래도 사용 중에만 기록하기": 앱 사용 중 권한만 있어도 시작 (앱을 켜 둔 동안만 기록) */
  const continueForegroundOnly = async () => {
    useLocationConsentStore.getState().chooseForegroundOnly();
    await finish();
  };

  return {
    view,
    busy,
    choices: choicesFor(view),
    os: Platform.OS,
    request,
    openSettings,
    continueForegroundOnly,
  };
}
