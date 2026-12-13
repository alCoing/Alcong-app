import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CanvasToolbar } from '@/components/canvas/CanvasToolbar';
import { PEN_COLORS, PEN_WIDTHS, type Pen } from '@/components/canvas/constants';
import { DrawingCanvas } from '@/components/canvas/DrawingCanvas';
import { renderStrokesToPng } from '@/components/canvas/image';
import { useLocalStrokes } from '@/components/canvas/useLocalStrokes';
import { Doodle } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/ErrorState';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SignedPolaroid } from '@/components/ui/SignedPolaroid';
import { useTabBarInset } from '@/components/ui/TabBar';
import { capabilities, realtime } from '@/data';
import { queryKeys } from '@/data/queryKeys';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useMe } from '@/features/settings/hooks/useProfile';
import { TopicCard } from '@/features/topic/components/TopicCard';
import { usePokePartner, useSubmitTopic, useTodayTopic } from '@/features/topic/hooks/useTopic';
import { useNow } from '@/hooks/useNow';
import { usePartnerPresence } from '@/hooks/useRealtimeSync';
import { josa } from '@/lib/text';
import { formatRemaining, formatTime } from '@/lib/time';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { Topic } from '@/types';

/** Figma 캔버스 362×300 */
const CANVAS_RATIO = 300 / 362;
const COLUMN_GAP = 18;

/** 오늘의 주제: 그리기 (131:2) → 상대 기다림 (138:2) → 둘 다 공개 (138:173) */
export default function TopicScreen() {
  const bottomInset = useTabBarInset();
  const qc = useQueryClient();
  const { data: today, isError, refetch, isRefetching } = useTodayTopic();
  const now = useNow();

  // 보고 있는 동안 공개되면 토스트 (내가 마지막으로 내도, 상대가 마지막으로 내도 옴)
  const [revealToast, setRevealToast] = useState(false);
  useEffect(() => realtime.subscribe('topic.revealed', () => setRevealToast(true)), []);
  useEffect(() => {
    if (!revealToast) return;
    const t = setTimeout(() => setRevealToast(false), 2500);
    return () => clearTimeout(t);
  }, [revealToast]);

  // 마감(자정)이 지나면 다음 주제로
  const deadline = today?.topic.deadline;
  useEffect(() => {
    if (deadline && now >= deadline) {
      void qc.invalidateQueries({ queryKey: queryKeys.topic });
    }
  }, [deadline, now, qc]);

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + spacing.lg }]}
        showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="오늘의 주제"
          right={
            <Chip height={30} onPress={() => router.push('/topic/history')}>
              기록 ›
            </Chip>
          }
        />
        <View style={styles.body}>
          {!today ? (
            isError ? (
              <ErrorState retrying={isRefetching} onRetry={() => void refetch()} />
            ) : (
              <ActivityIndicator color={colors.primary} style={styles.loading} />
            )
          ) : (
            <>
              <TopicCard today={today} now={now} />
              {!today.topic.mine ? (
                // 날짜가 바뀌면 캔버스를 새로 시작
                <DrawStep
                  key={today.topic.date}
                  topic={today.topic}
                  closed={now >= today.topic.deadline}
                />
              ) : today.topic.revealed ? (
                <RevealedStep topic={today.topic} toast={revealToast} />
              ) : (
                <WaitingStep topic={today.topic} now={now} />
              )}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function useCanvasSize() {
  const { width } = useWindowDimensions();
  const canvasWidth = width - spacing.screen * 2;
  return { width: canvasWidth, height: Math.round(canvasWidth * CANVAS_RATIO) };
}

function useCardWidth() {
  const { width } = useWindowDimensions();
  return Math.floor((width - spacing.screen * 2 - COLUMN_GAP) / 2);
}

/** 그리기 (Figma 131:2) */
function DrawStep({ topic, closed }: { topic: Topic; closed: boolean }) {
  const size = useCanvasSize();
  const partner = usePartnerName();
  const canvas = useLocalStrokes();
  const submit = useSubmitTopic();
  const [pen, setPen] = useState<Pen>({
    color: PEN_COLORS[0],
    width: PEN_WIDTHS[1].value,
    erase: false,
  });
  const [confirm, setConfirm] = useState<'submit' | 'clear' | null>(null);
  const empty = canvas.strokes.length === 0;

  const onSubmit = () => {
    let image: string;
    try {
      image = renderStrokesToPng(canvas.strokes, size.width, size.height);
    } catch (e) {
      console.warn('[topic] 이미지 만들기 실패', e);
      setConfirm(null);
      Alert.alert('제출하지 못했어요', '잠시 후 다시 해 주세요.');
      return;
    }
    submit.mutate(image, {
      onSettled: () => setConfirm(null),
      onError: (e) => Alert.alert('제출하지 못했어요', e.message),
    });
  };

  return (
    <>
      {topic.partner ? (
        <View style={styles.partnerDone}>
          <AppText variant="callout" color="inkSecondary" align="center">
            {`${josa(partner, '은', '는')} 벌써 그렸어요. 나도 그리면 서로 공개돼요!`}
          </AppText>
        </View>
      ) : null}

      <View style={size}>
        <DrawingCanvas
          strokes={canvas.strokes}
          pen={pen}
          disabled={submit.isPending}
          onStrokeEnd={canvas.add}
          style={StyleSheet.absoluteFill}
        />
        <View pointerEvents="none" style={styles.canvasTag}>
          <Chip tone="warm" height={26} textVariant="callout">
            {topic.title}
          </Chip>
        </View>
        {empty ? (
          <View pointerEvents="none" style={styles.canvasHint}>
            <Doodle name="waiting" width={140} />
            <AppText variant="button" color="canvasHint" align="center">
              여기에 그려보세요 ✎
            </AppText>
          </View>
        ) : null}
      </View>

      <CanvasToolbar
        pen={pen}
        onChange={setPen}
        onUndo={canvas.undo}
        onClear={() => setConfirm('clear')}
        canUndo={!empty}
        canClear={!empty}
      />

      <Button
        label={closed ? '마감됐어요' : '다 그렸어요, 제출하기'}
        size="medium"
        disabled={empty || closed}
        onPress={() => setConfirm('submit')}
      />

      <ConfirmDialog
        open={confirm === 'submit'}
        title="이대로 제출할까요?"
        body="제출하고 나면 고칠 수 없어요."
        confirmLabel="제출하기"
        loading={submit.isPending}
        onConfirm={onSubmit}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'clear'}
        title="모두 지울까요?"
        confirmLabel="모두 지우기"
        onConfirm={() => {
          canvas.clear();
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}

/** 내 그림 폴라로이드 */
function MyPolaroid({ topic, width }: { topic: Topic; width: number }) {
  const { data: me } = useMe();
  return (
    <SignedPolaroid
      width={width}
      image={topic.mine?.image ?? null}
      name={me?.name ?? '나'}
      label="나"
      caption={topic.mine ? formatTime(topic.mine.submittedAt) : undefined}
      accessibilityLabel="내 그림"
    />
  );
}

/** 상대를 기다림 (Figma 138:2) */
function WaitingStep({ topic, now }: { topic: Topic; now: number }) {
  const cardWidth = useCardWidth();
  const partner = usePartnerName();
  const presence = usePartnerPresence();
  const poke = usePokePartner();

  const onPoke = () =>
    poke.mutate(undefined, {
      onSuccess: (result) => {
        if (result.ok) {
          Alert.alert(`${josa(partner, '을', '를')} 콕 찔렀어요 👉`);
        } else {
          Alert.alert(
            '조금 있다가 다시 찔러 주세요',
            `${formatRemaining(Math.max(result.retryAt - now, 0))} 뒤에 다시 할 수 있어요.`,
          );
        }
      },
      onError: (e) => Alert.alert('보내지 못했어요', e.message),
    });

  return (
    <>
      <View style={[styles.pair, styles.pairWaiting]}>
        <MyPolaroid topic={topic} width={cardWidth} />
        <View
          style={[styles.waiting, { width: cardWidth, height: cardWidth * (222 / 172) }]}
          accessible
          accessibilityLabel={`${partner} 기다리는 중`}>
          <Doodle name="waiting" width={cardWidth * 0.8} />
          <AppText align="center" numberOfLines={1}>
            {`${josa(partner, '을', '를')} 기다리는 중…`}
          </AppText>
          <AppText variant="footnote" color="inkSecondary" align="center">
            {`${partner} · ${presence.online ? '접속 중' : '오프라인'}`}
          </AppText>
        </View>
      </View>
      {capabilities.poke ? (
        <Button
          label={`${partner} 콕 찌르기 👉`}
          variant="soft"
          loading={poke.isPending}
          onPress={onPoke}
        />
      ) : null}
    </>
  );
}

/** 둘 다 공개 (Figma 138:173) */
function RevealedStep({ topic, toast }: { topic: Topic; toast: boolean }) {
  const cardWidth = useCardWidth();
  const partner = usePartnerName();

  return (
    <>
      <View style={styles.toastSlot}>
        {toast ? (
          <Animated.View entering={ZoomIn} exiting={FadeOut} style={styles.toast}>
            <PencilTexture />
            <AppText variant="body" color="white">
              서로의 그림이 공개됐어요
            </AppText>
          </Animated.View>
        ) : null}
      </View>

      <Animated.View entering={FadeIn.duration(600)} style={styles.pair}>
        <MyPolaroid topic={topic} width={cardWidth} />
        <SignedPolaroid
          width={cardWidth}
          image={topic.partner?.image ?? null}
          name={partner}
          label={partner}
          tone="primaryLight"
          caption={topic.partner ? formatTime(topic.partner.submittedAt) : undefined}
          accessibilityLabel={`${partner} 그림`}
        />
      </Animated.View>

      <View style={styles.doneNote}>
        <PencilTexture opacity={0.7} />
        <AppText variant="headline" color="success">
          오늘의 주제 완료!
        </AppText>
        <AppText variant="label" color="inkSecondary" style={styles.doneBody}>
          펫이 경험치를 받았고, 두 그림은 펫 방 액자에 걸려요.
        </AppText>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    paddingTop: spacing.xs,
  },
  body: {
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.sm,
    gap: 14,
  },
  loading: {
    marginTop: spacing.xxxl,
  },
  partnerDone: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.note,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  canvasTag: {
    position: 'absolute',
    left: 11,
    top: 11,
  },
  canvasHint: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingTop: spacing.lg,
  },
  pair: {
    flexDirection: 'row',
    gap: COLUMN_GAP,
  },
  pairWaiting: {
    marginTop: spacing.md,
    marginBottom: spacing.xxl,
  },
  waiting: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.unread,
    borderWidth: borderWidth.hairline,
    borderStyle: 'dashed',
    borderColor: colors.line,
    borderRadius: radius.note,
    paddingHorizontal: spacing.xs,
  },
  toastSlot: {
    height: 36,
    alignItems: 'center',
  },
  toast: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.primary,
  },
  doneNote: {
    marginTop: spacing.xxl,
    overflow: 'hidden',
    backgroundColor: colors.successSoft,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.cardLarge,
    paddingHorizontal: 17,
    paddingTop: 15,
    paddingBottom: spacing.lg,
    gap: spacing.xs,
  },
  doneBody: {
    lineHeight: Math.round(16 * 1.45),
    maxWidth: 260,
  },
});
