import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient, setupQueryFocus } from '@/data/queryClient';
import { DevPanel } from '@/dev/DevPanel';
import { useAppStep, type AppStep } from '@/features/auth/hooks/useAppStep';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { colors, fontFamily } from '@/theme';

SplashScreen.preventAutoHideAsync();
setupQueryFocus();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fontFamily.hand]: require('@/assets/fonts/OwnglyphPDH.ttf'),
  });
  const [queryClient] = useState(createQueryClient);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <BottomSheetModalProvider>
            <StatusBar style="dark" />
            {fontsLoaded || fontError ? <RootNavigator /> : null}
          </BottomSheetModalProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** 단계마다 머무를 화면 */
const STEP_ROUTE: Record<Exclude<AppStep, 'loading'>, Href> = {
  login: '/login',
  connect: '/connect',
  coupleInfo: '/couple-info',
  petEgg: '/pet-egg',
  petName: '/pet-name',
  app: '/',
};

/**
 * 세션·커플·펫 상태로 단계를 정하고, 그 단계의 화면만 열어 둡니다 (개발계획 3.3).
 * 단계가 바뀌면 (로그인, 연결, 부화 등) 해당 화면으로 자동 이동합니다.
 */
function RootNavigator() {
  useRealtimeSync();
  const step = useAppStep();

  useEffect(() => {
    if (step !== 'loading') SplashScreen.hideAsync();
  }, [step]);

  // 저장된 세션을 읽는 동안은 스플래시를 유지
  if (step === 'loading') return null;
  const redirectTo = STEP_ROUTE[step];

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.paper },
        }}>
        <Stack.Protected guard={step === 'login'} redirectTo={redirectTo}>
          <Stack.Screen name="(auth)/login" />
        </Stack.Protected>
        <Stack.Protected guard={step === 'connect'} redirectTo={redirectTo}>
          <Stack.Screen name="(onboarding)/connect" />
        </Stack.Protected>
        <Stack.Protected guard={step === 'coupleInfo'} redirectTo={redirectTo}>
          <Stack.Screen name="(onboarding)/couple-info" />
        </Stack.Protected>
        <Stack.Protected guard={step === 'petEgg'} redirectTo={redirectTo}>
          <Stack.Screen name="(onboarding)/pet-egg" />
        </Stack.Protected>
        <Stack.Protected guard={step === 'petName'} redirectTo={redirectTo}>
          <Stack.Screen name="(onboarding)/pet-name" options={{ animation: 'fade' }} />
        </Stack.Protected>
        <Stack.Protected guard={step === 'app'} redirectTo={redirectTo}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        </Stack.Protected>
        {/* 단계와 상관없이 열 수 있는 화면 */}
        <Stack.Screen name="invite/[code]" />
        <Stack.Screen name="dev/catalog" />
      </Stack>
      {__DEV__ ? <DevPanel /> : null}
    </>
  );
}
