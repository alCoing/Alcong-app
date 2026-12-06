import { useState } from 'react';
import { Alert } from 'react-native';

import type { SaveResult } from '@/lib/gallery';

/** 갤러리 저장 + 결과 안내 (저장함, 권한 없음, 실패) */
export function useGallerySave() {
  const [saving, setSaving] = useState(false);

  const save = async (task: () => Promise<SaveResult>) => {
    setSaving(true);
    try {
      const result = await task();
      if (result === 'denied') {
        Alert.alert('사진 접근 권한이 필요해요', '설정에서 사진 추가를 허용해 주세요.');
      } else {
        Alert.alert('갤러리에 저장했어요');
      }
    } catch (e) {
      console.warn('[gallery] 저장 실패', e);
      Alert.alert('저장하지 못했어요', '잠시 후 다시 해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  return { saving, save };
}
