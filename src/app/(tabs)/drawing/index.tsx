import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, View, useWindowDimensions } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CanvasToolbar } from '@/components/canvas/CanvasToolbar';
import { PEN_COLORS, PEN_WIDTHS, type Pen } from '@/components/canvas/constants';
import { DrawingCanvas } from '@/components/canvas/DrawingCanvas';
import { renderStrokesToPng } from '@/components/canvas/image';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useTabBarInset } from '@/components/ui/TabBar';
import { realtime } from '@/data';
import { useCouple } from '@/features/couple/hooks/useCouple';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { useSendDrawing } from '@/features/drawing/hooks/useDrawings';
import { useSharedCanvas } from '@/features/drawing/hooks/useSharedCanvas';
import { usePartnerPresence } from '@/hooks/useRealtimeSync';
import { josa } from '@/lib/text';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { PresenceState } from '@/types';

/** Figma 캔버스 362×300 */
const CANVAS_RATIO = 300 / 362;
/** 그림 보내기 경험치 (목업 rules EXP.drawing과 같음) */
const DRAWING_EXP = 10;

/** 같이 그리기 (Figma 138:445) */
export default function DrawingScreen() {
  const bottomInset = useTabBarInset();
  const { width: screenWidth } = useWindowDimensions();
  const canvasWidth = screenWidth - spacing.screen * 2;
  const canvasHeight = Math.round(canvasWidth * CANVAS_RATIO);

  const { data: couple } = useCouple();
  const partner = usePartnerName();
  const presence = usePartnerPresence();
  const canvas = useSharedCanvas(couple?.id ?? null);
  const send = useSendDrawing();

  const [pen, setPen] = useState<Pen>({
    color: PEN_COLORS[0],
    width: PEN_WIDTHS[1].value,
    erase: false,
  });
  const [confirm, setConfirm] = useState<'send' | 'clear' | null>(null);
  const [sent, setSent] = useState(false);

  // 이 화면에 있는 동안 상대에게 "그리는 중"으로 보임
  useFocusEffect(
    useCallback(() => {
      realtime.setPresence({ screen: 'canvas' });
      return () => realtime.setPresence({ screen: 'home' });
    }, []),
  );

  useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(false), 2500);
    return () => clearTimeout(t);
  }, [sent]);

  const empty = canvas.strokes.length === 0;

  const failSend = (e: unknown) => {
    console.warn('[drawing] 그림 보내기 실패', e);
    setConfirm(null);
    Alert.alert('그림을 보내지 못했어요', '잠시 후 다시 해 주세요.');
  };

  const onSend = () => {
    let image: string;
    try {
      image = renderStrokesToPng(canvas.strokes, canvasWidth, canvasHeight);
    } catch (e) {
      failSend(e);
      return;
    }
    send.mutate(image, {
      onSuccess: () => {
        setConfirm(null);
        canvas.clear();
        setSent(true);
      },
      onError: failSend,
    });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomInset + spacing.lg }]}
        showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="같이 그리기"
          right={
            <Chip height={30} onPress={() => router.push('/drawing/history')}>
              기록 ›
            </Chip>
          }
        />

        <View style={styles.body}>
          <PartnerStatus name={partner} presence={presence} />

          <DrawingCanvas
            strokes={canvas.strokes}
            liveStrokes={canvas.liveStrokes}
            cursor={canvas.cursor}
            cursorLabel={partner}
            pen={pen}
            disabled={!couple || canvas.isLoading}
            onStrokeChunk={canvas.sendChunk}
            onStrokeEnd={canvas.addMine}
            style={{ width: canvasWidth, height: canvasHeight }}
          />

          <CanvasToolbar
            pen={pen}
            onChange={setPen}
            onUndo={canvas.undo}
            onClear={() => setConfirm('clear')}
            canUndo={canvas.canUndo}
            canClear={!empty}
          />

          <View style={styles.sendBlock}>
            <Button
              label={`${partner}에게 보내기`}
              disabled={empty}
              onPress={() => setConfirm('send')}
            />
            <AppText variant="callout" color="inkSecondary" align="center">
              {sent
                ? `그림을 보냈어요 · 경험치 +${DRAWING_EXP}`
                : `보내면 ${partner}의 홈과 위젯에 표시돼요 · 경험치 +${DRAWING_EXP}`}
            </AppText>
          </View>

          <View style={styles.note}>
            <PencilTexture opacity={0.7} />
            <AppText variant="input">함께 그리는 캔버스</AppText>
            <View style={styles.noteBody}>
              <AppText variant="callout" color="inkSecondary" style={styles.noteLine}>
                · 둘 다 들어와 있으면 {josa(partner, '이', '가')} 그리는 선이 실시간으로 보여요.
              </AppText>
              <AppText variant="callout" color="inkSecondary" style={styles.noteLine}>
                · 그린 선은 저장돼서 나중에 들어와도 그대로 있어요.
              </AppText>
              <AppText variant="callout" color="inkSecondary" style={styles.noteLine}>
                · 실행 취소는 내가 그린 선만 지워요.
              </AppText>
            </View>
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        open={confirm === 'send'}
        title={`${partner}에게 보낼까요?`}
        body="보내고 나면 캔버스가 비워져요."
        confirmLabel="보내기"
        loading={send.isPending}
        onConfirm={onSend}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'clear'}
        title="캔버스를 모두 지울까요?"
        body={`${josa(partner, '이', '가')} 그린 선도 함께 지워져요.`}
        confirmLabel="모두 지우기"
        onConfirm={() => {
          canvas.clear();
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </SafeAreaView>
  );
}

/** 상대 접속 상태 (Figma 138:449~453: 아바타 26, 이름 17, 초록 점 + "접속 중") */
function PartnerStatus({ name, presence }: { name: string; presence: PresenceState }) {
  const inCanvas = presence.online && presence.screen === 'canvas';
  const label = inCanvas ? '접속 중' : presence.online ? '다른 화면에 있어요' : '오프라인';

  return (
    <View style={styles.status} accessibilityLabel={`${name}, ${label}`}>
      <Avatar name={name} size={26} tone="primaryLight" />
      <AppText>{name}</AppText>
      <View style={[styles.dot, { backgroundColor: inCanvas ? colors.leaf : colors.inkFaint }]} />
      <AppText variant="callout" color="inkSecondary">
        {label}
      </AppText>
    </View>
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
    paddingTop: spacing.xs,
    gap: 14,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 4,
  },
  sendBlock: {
    gap: spacing.xs,
  },
  note: {
    overflow: 'hidden',
    backgroundColor: colors.primarySoft,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.note,
    paddingHorizontal: 15,
    paddingTop: 11,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  noteBody: {
    gap: 2,
  },
  noteLine: {
    lineHeight: Math.round(15 * 1.55),
  },
});
