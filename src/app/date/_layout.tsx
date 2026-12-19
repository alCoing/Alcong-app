import { Stack } from 'expo-router';

import { colors } from '@/theme';

export default function DateLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.paper },
        // 진행 중 화면에서 실수로 밀어서 나가지 않게
        gestureEnabled: false,
      }}>
      {/* 기록을 보는 화면은 밀어서 뒤로 갈 수 있다 */}
      <Stack.Screen name="[id]/index" options={{ gestureEnabled: true }} />
      <Stack.Screen name="[id]/map" options={{ gestureEnabled: true }} />
    </Stack>
  );
}
