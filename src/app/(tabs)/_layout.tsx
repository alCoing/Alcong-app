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
      <Tabs.Screen name="index" />
      <Tabs.Screen name="topic/index" />
      <Tabs.Screen name="drawing/index" />
      <Tabs.Screen name="chat" />
      <Tabs.Screen name="pet" />
    </Tabs>
  );
}
