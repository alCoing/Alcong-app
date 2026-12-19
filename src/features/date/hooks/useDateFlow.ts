import { router } from 'expo-router';
import { Alert, Linking } from 'react-native';

import type { DateSession } from '@/types';

import { ensureLocationPermission } from '../location/permissions';
import { flushPoints, hasPending } from '../location/uploader';
import { useDateDeviceStore } from '../store';
import { useEndDate, useStartDate } from './useDates';

/**
 * 데이트 시작·합류. 위치 권한을 먼저 확인하고, 허용되면 시작(또는 상대가 시작한 데이트에 합류)한 뒤 진행 화면으로 간다.
 * 권한 안내 화면은 별도 이슈에서 만든다. 여기서는 간단한 알림만 띄운다.
 */
export function useStartDateFlow() {
  const start = useStartDate();
  const join = useDateDeviceStore((s) => s.join);

  const run = async () => {
    const { status: permission } = await ensureLocationPermission();
    if (permission !== 'granted') {
      Alert.alert(
        '위치 권한이 필요해요',
        '이동 경로를 기록하려면 위치 접근을 허용해 주세요.',
        permission === 'blocked'
          ? [{ text: '닫기' }, { text: '설정 열기', onPress: () => void Linking.openSettings() }]
          : [{ text: '확인' }],
      );
      return;
    }
    try {
      const session = await start.mutateAsync();
      join(session.id);
      router.push('/date/active');
    } catch {
      Alert.alert('데이트를 시작하지 못했어요', '잠시 뒤에 다시 해 주세요.');
    }
  };

  return { run, pending: start.isPending };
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
