import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { router, Stack, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { ErrorState } from '@/components/ui/ErrorState';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { onSessionExpired } from '@/data';
import { createQueryClient, setupQueryFocus } from '@/data/queryClient';
import { DevPanel } from '@/dev/DevPanel';
import { useAppStep, type AppStep } from '@/features/auth/hooks/useAppStep';
import { LockScreen } from '@/features/lock/components/LockScreen';
import { loadLock, useLockStore, watchAppState } from '@/features/lock/store';
import { NotificationBanner } from '@/features/notification/components/NotificationBanner';
import { PushSync } from '@/features/push/PushSync';
import { WidgetSync } from '@/features/widget/hooks/useWidgetSync';
import { useRealtimeSync } from '@/hooks/useRealtimeSync';
import { watchNetwork } from '@/lib/network';
import { colors, fontFamily } from '@/theme';

SplashScreen.preventAutoHideAsync();
setupQueryFocus();
void loadLock();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    [fontFamily.hand]: require('@/assets/fonts/OwnglyphPDH.ttf'),
  });
  const [queryClient] = useState(createQueryClient);

  // 인터넷이 끊겼다 다시 이어지면 화면 데이터를 다시 불러옴
  useEffect(() => {
    let wasOffline = false;
    void watchNetwork((connected) => {
      if (connected && wasOffline) void queryClient.invalidateQueries();
      wasOffline = !connected;
    });
  }, [queryClient]);

  // 서버 로그인이 풀리면(토큰 갱신 실패) 세션을 다시 확인해 로그인 화면으로 보냄
  useEffect(() => onSessionExpired(() => void queryClient.invalidateQueries()), [queryClient]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          {fontsLoaded || fontError ? <RootNavigator /> : null}
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** 단계마다 머무를 화면 */
const STEP_ROUTE: Record<Exclude<AppStep, 'loading' | 'error'>, Href> = {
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
  const lockReady = useLockStore((s) => s.ready);
  const locked = useLockStore((s) => s.locked);

  useEffect(watchAppState, []);

  const prevStep = useRef<AppStep>('loading');

  useEffect(() => {
    if (step === 'loading' || !lockReady) return;
    SplashScreen.hideAsync();
    // 오류 화면은 단계로 치지 않음 (다시 불러오면 원래 단계로 돌아감)
    if (step === 'error') return;
    // 화면을 보는 중에 단계가 바뀌면 (상대가 연결, 로그아웃 등) 새 단계 화면으로 보냄.
    // 처음 열 때는 딥링크(초대 링크)를 살리려고 이동하지 않고 Protected에 맡김
    const prev = prevStep.current;
    prevStep.current = step;
    if (prev !== 'loading' && prev !== step) router.replace(STEP_ROUTE[step]);
  }, [step, lockReady]);

  // 처음 저장된 세션을 읽는 동안은 스플래시를 유지
  if (step === 'loading' || !lockReady) return null;
  if (step === 'error') return <StartupError />;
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
          <Stack.Screen name="notifications" />
          <Stack.Screen name="settings/index" />
          <Stack.Screen name="widgets" />
        </Stack.Protected>
        {/* 단계와 상관없이 열 수 있는 화면 */}
        <Stack.Screen name="invite/[code]" />
        <Stack.Screen name="dev/catalog" />
      </Stack>
      {step === 'app' ? <NotificationBanner /> : null}
      {step === 'app' ? <WidgetSync /> : null}
      {step === 'app' ? <PushSync /> : null}
      {step === 'app' && locked ? <LockScreen /> : null}
      <OfflineBanner />
      {__DEV__ ? <DevPanel /> : null}
    </>
  );
}

/** 앱을 켤 때 세션·커플·펫을 불러오지 못함 */
function StartupError() {
  const qc = useQueryClient();
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      await qc.refetchQueries();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <SafeAreaView style={styles.startupError}>
      <ErrorState title="알콩을 열지 못했어요" retrying={retrying} onRetry={retry} />
      <OfflineBanner />
      {__DEV__ ? <DevPanel /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  startupError: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
});
