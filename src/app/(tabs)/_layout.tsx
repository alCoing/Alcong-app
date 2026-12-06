import { Tabs } from 'expo-router/js-tabs';

import { GrowthCelebration } from '@/features/pet/components/GrowthCelebration';
import { TabBar } from '@/components/ui/TabBar';
import { colors } from '@/theme';

export default function TabsLayout() {
  return (
    <>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.paper },
        }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="topic" />
        <Tabs.Screen name="drawing" />
        <Tabs.Screen name="chat" />
        <Tabs.Screen name="pet" />
      </Tabs>
      <GrowthCelebration />
    </>
  );
}
