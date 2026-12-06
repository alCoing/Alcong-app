import { Stack } from 'expo-router';

import { colors } from '@/theme';

/** 오늘의 주제 탭: 오늘의 주제 → 주제 기록 */
export default function TopicLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }}
    />
  );
}
