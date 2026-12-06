import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Alert } from 'react-native';

import type { CareResult } from '@/types';

import { useFeedPet, usePatPet } from './usePet';

/**
 * 밥 주기, 쓰다듬기 + 반응(햅틱, 통통 뛰기).
 * 홈과 펫 화면이 같이 씀. 결과는 펫 쿼리를 다시 불러서 두 화면에 함께 반영됨.
 */
export function useCare() {
  const feed = useFeedPet();
  const pat = usePatPet();
  const [bounceKey, setBounceKey] = useState(0);

  const handle = (kind: 'feed' | 'pat') => (result: CareResult) => {
    if (result.ok) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setBounceKey((k) => k + 1);
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    if (result.error === 'limit') {
      Alert.alert(
        kind === 'feed' ? '오늘은 밥을 다 줬어요' : '오늘은 많이 쓰다듬어 줬어요',
        '내일 또 해 주세요!',
      );
    }
  };

  const onError = () => Alert.alert('잠시 후 다시 시도해 주세요');

  return {
    bounceKey,
    busy: feed.isPending || pat.isPending,
    feed: () => feed.mutate(undefined, { onSuccess: handle('feed'), onError }),
    pat: () => pat.mutate(undefined, { onSuccess: handle('pat'), onError }),
  };
}
