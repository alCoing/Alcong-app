import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import type { DateSession } from '@/types';

import { getLocationAccess } from '../location/permissions';
import { decideStartStep } from '../permissions/decide';
import { useLocationConsentStore } from '../permissions/store';
import { flushPoints, hasPending } from '../location/uploader';
import { useDateDeviceStore } from '../store';
import { useEndDate, useStartDate } from './useDates';

/**
 * 데이트를 실제로 시작(또는 상대가 시작한 데이트에 합류)하고 진행 화면으로 간다.
 * 위치 권한과 약관 동의는 이미 끝났다고 보고 부른다 (`useStartDateFlow`나 권한 안내 화면이 확인한다).
 */
export function useBeginDate() {
  const start = useStartDate();
  const join = useDateDeviceStore((s) => s.join);

  const begin = async (navigate: 'push' | 'replace' = 'push') => {
    try {
      const session = await start.mutateAsync();
      join(session.id);
      if (navigate === 'replace') router.replace('/date/active');
      else router.push('/date/active');
    } catch {
      Alert.alert('데이트를 시작하지 못했어요', '잠시 뒤에 다시 해 주세요.');
    }
  };

  return { begin, pending: start.isPending };
}

/**
 * 데이트 시작 버튼. 약관 동의와 위치 권한을 확인해서
 * - 동의가 없으면 위치정보 이용약관 화면
 * - 권한이 부족하면 마스코트 권한 안내 화면 (이미 허용돼 있으면 건너뜀)
 * - 다 됐으면 바로 시작
 */
export function useStartDateFlow() {
  const { begin, pending } = useBeginDate();
  const [checking, setChecking] = useState(false);

  const run = async () => {
    setChecking(true);
    try {
      const consent = useLocationConsentStore;
      // 저장된 동의를 아직 못 읽었으면 기다린다 (동의한 사람에게 약관을 또 보이지 않으려고)
      if (!consent.persist.hasHydrated()) await consent.persist.rehydrate();
      const { termsAgreedAt, foregroundOnlyChosen } = consent.getState();
      const step = decideStartStep({
        termsAgreed: termsAgreedAt !== null,
        access: await getLocationAccess(),
        foregroundOnlyChosen,
      });
      if (step === 'terms') router.push('/permissions/location-terms');
      else if (step === 'guide') router.push('/permissions/location');
      else await begin('push');
    } finally {
      setChecking(false);
    }
  };

  return { run, pending: pending || checking };
}

/** 인터넷이 안 돼서 못 올린 경로가 있을 때 그래도 끝낼지 묻는다 */
function confirmEndWithPending(): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      '아직 올리지 못한 경로가 있어요',
      '인터넷에 연결된 뒤에 끝내면 경로가 빠지지 않아요. 그래도 지금 끝낼까요?',
      [
        { text: '연결 후 끝낼게요', style: 'cancel', onPress: () => resolve(false) },
        { text: '그래도 끝내기', onPress: () => resolve(true) },
      ],
      { cancelable: false },
    );
  });
}

/** 데이트 끝내기: 남은 위치를 보내고 종료한 뒤 요약 화면으로 간다 */
export function useEndDateFlow() {
  const end = useEndDate();

  const run = async (session: DateSession) => {
    try {
      // 끝난 데이트에는 점을 더 올릴 수 없어서, 끝내기 전에 남은 점을 모두 보낸다
      await flushPoints({ force: true });
      if ((await hasPending(session.id)) && !(await confirmEndWithPending())) return;
      await end.mutateAsync(session.id);
      router.replace({ pathname: '/date/summary/[id]', params: { id: session.id } });
    } catch {
      Alert.alert('데이트를 끝내지 못했어요', '잠시 뒤에 다시 해 주세요.');
    }
  };

  return { run, pending: end.isPending };
}
