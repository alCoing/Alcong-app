import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient, setupQueryFocus } from '@/data/queryClient';
import { DevPanel } from '@/dev/DevPanel';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { colors, fontFamily } from '@/theme';

SplashScreen.preventAutoHideAsync();
setupQueryFocus();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fontFamily.hand]: require('@/assets/fonts/OwnglyphPDH.ttf'),
  });
  const [queryClient] = useState(createQueryClient);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RealtimeSync />
          <BottomSheetModalProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.paper },
              }}
            />
            {__DEV__ ? <DevPanel /> : null}
          </BottomSheetModalProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** 실시간 이벤트 → react-query 캐시 갱신 */
function RealtimeSync() {
  useRealtimeSync();
  return null;
}
