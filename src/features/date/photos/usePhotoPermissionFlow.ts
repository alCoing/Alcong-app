import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';

import {
  canScanLibrary,
  decideAfterPhotoRequest,
  type PhotoAccess,
  type PhotoGuideView,
} from './access';
import { getPhotoAccess, presentMorePhotos, requestPhotoAccess } from './permissions';

/**
 * 사진 권한 안내 화면의 흐름. 끝나면(전체 허용, 또는 "선택한 사진만"으로 계속) `onDone`.
 * "선택한 사진만"(limited)은 막지 않고 계속할 수 있다. 사진 고르는 화면이 더 고르기·직접 고르기를 이어서 안내한다.
 */
export function usePhotoPermissionFlow(onDone: () => void) {
  const [view, setView] = useState<PhotoGuideView>('intro');
  const [busy, setBusy] = useState(false);
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone();
  };

  const apply = (access: PhotoAccess) => {
    const next = decideAfterPhotoRequest(access);
    if (next.kind === 'done') finish();
    else setView(next.view);
  };

  const latest = useRef({ finish, apply });
  useEffect(() => {
    latest.current = { finish, apply };
  });

  // 이미 전체 허용이면 안내 없이 넘어간다
  useEffect(() => {
    let alive = true;
    void getPhotoAccess().then((a) => {
      if (alive && a === 'full') latest.current.finish();
    });
    return () => {
      alive = false;
    };
  }, []);

  // 설정 앱에서 돌아왔을 때
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || view === 'intro') return;
      void getPhotoAccess().then((a) => latest.current.apply(a));
    });
    return () => sub.remove();
  }, [view]);

  const request = async () => {
    setBusy(true);
    try {
      apply(await requestPhotoAccess());
    } finally {
      setBusy(false);
    }
  };

  /** "선택한 사진만" 상태에서 사진 더 고르기 */
  const pickMore = async () => {
    await presentMorePhotos();
    if (canScanLibrary(await getPhotoAccess())) finish();
  };

  return {
    view,
    busy,
    os: Platform.OS,
    request,
    pickMore,
    continueLimited: finish,
    openSettings: () => void Linking.openSettings(),
    skip: () => router.back(),
  };
}
