import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PageHeading } from '@/components/ui/PageHeading';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { colors, spacing } from '@/theme';

const STEPS = ['커플 연결', '커플 정보', '펫 받기'] as const;

type Props = {
  /** 진행 표시 (0 커플 연결, 1 커플 정보, 2 펫 받기) */
  step: 0 | 1 | 2;
  title: string;
  subtitle?: string;
  subtitleSize?: 'callout' | 'body';
  children: ReactNode;
  /** 화면 아래에 붙는 영역 (다음 버튼, 다른 계정으로 로그인) */
  footer?: ReactNode;
};

/** 온보딩 화면 공통 틀 (Figma 136:2 등: 진행 표시 → 큰 제목 → 내용 → 아래 버튼) */
export function OnboardingLayout({ step, title, subtitle, subtitleSize, children, footer }: Props) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ProgressSteps steps={STEPS} current={step} />
          <PageHeading
            title={title}
            subtitle={subtitle}
            subtitleSize={subtitleSize}
            style={styles.heading}
          />
          {children}
        </ScrollView>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xxs,
    paddingBottom: spacing.xl,
  },
  heading: {
    marginTop: spacing.lg,
    marginBottom: spacing.xxl,
  },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
});
