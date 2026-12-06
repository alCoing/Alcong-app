import { Stack } from 'expo-router';

import { colors } from '@/theme';

/** 그림 탭: 같이 그리기 → 그림 기록 */
export default function DrawingLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}
    />
  );
}
