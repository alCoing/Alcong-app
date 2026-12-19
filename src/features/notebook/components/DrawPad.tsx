import { useState } from 'react';
import { Alert, StyleSheet, View, useWindowDimensions } from 'react-native';

import { CanvasToolbar } from '@/components/canvas/CanvasToolbar';
import { DrawingCanvas } from '@/components/canvas/DrawingCanvas';
import { PEN_COLORS, PEN_WIDTHS, type Pen } from '@/components/canvas/constants';
import { renderStrokesToPng } from '@/components/canvas/image';
import { useLocalStrokes } from '@/components/canvas/useLocalStrokes';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { spacing } from '@/theme';

/** 손그림 이미지를 뽑을 때 화면 크기의 몇 배로 할지 (용량과 선명도 사이) */
const EXPORT_SCALE = 1.5;
/** 캔버스 세로/가로 */
const CANVAS_RATIO = 0.9;

type Props = {
  onCancel: () => void;
  /** 그림을 이미지로 만들었을 때 (투명 바탕 PNG, 가로/세로 비율) */
  onDone: (drawing: { uri: string; aspect: number }) => void;
};

/**
 * 수첩에 붙일 손그림 그리기. 기존 손그림 캔버스·팔레트를 그대로 쓰고,
 * 끝내면 선 데이터를 투명 바탕 PNG로 뽑아 넘긴다.
 */
export function DrawPad({ onCancel, onDone }: Props) {
  const { width: screenWidth } = useWindowDimensions();
  const [pen, setPen] = useState<Pen>({
    color: PEN_COLORS[0],
    width: PEN_WIDTHS[1].value,
    erase: false,
  });
  const { strokes, add, undo, clear } = useLocalStrokes();

  const width = screenWidth - spacing.screen * 2;
  const height = Math.round(width * CANVAS_RATIO);

  const finish = () => {
    // 지우개로 다 지운 선은 그림으로 치지 않는다
    if (strokes.every((s) => s.erase)) {
      onCancel();
      return;
    }
    try {
      const uri = renderStrokesToPng(strokes, width, height, EXPORT_SCALE, null);
      onDone({ uri, aspect: width / height });
    } catch {
      Alert.alert('그림을 만들지 못했어요', '잠시 뒤에 다시 해 주세요.');
    }
  };

  return (
    <View style={styles.wrap}>
      <AppText variant="callout" color="inkSecondary">
        그린 그림은 수첩 위에 붙여서 옮기고 크기를 바꿀 수 있어요.
      </AppText>
      <DrawingCanvas strokes={strokes} pen={pen} onStrokeEnd={add} style={{ width, height }} />
      <CanvasToolbar
        pen={pen}
        onChange={setPen}
        onUndo={undo}
        onClear={clear}
        canUndo={strokes.length > 0}
        canClear={strokes.length > 0}
      />
      <View style={styles.buttons}>
        <View style={styles.flex}>
          <Button label="취소" variant="outline" size="medium" onPress={onCancel} />
        </View>
        <View style={styles.flex}>
          <Button
            label="붙이기"
            size="medium"
            disabled={strokes.every((s) => s.erase)}
            onPress={finish}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, paddingHorizontal: spacing.screen },
  buttons: { flexDirection: 'row', gap: spacing.xs },
  flex: { flex: 1 },
});
