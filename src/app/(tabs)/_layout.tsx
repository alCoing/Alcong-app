import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/ui/TabBar';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.paper },
      }}>
      {/* 탭을 더할 때는 여기에 Screen을 추가하고 TabBar의 TABS에 라벨·아이콘을 등록합니다 */}
      <Tabs.Screen name="index" />
      <Tabs.Screen name="records" />
      <Tabs.Screen name="notebook" />
      <Tabs.Screen name="chat" />
    </Tabs>
  );
}
