import { Canvas, Group, Path, Skia } from '@shopify/react-native-skia';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { uid } from '@/lib/id';
import { borderWidth, colors } from '@/theme';

import { GRID_SIZE, MIN_POINT_GAP, type Pen } from './constants';
import { clamp01, strokePixelWidth, traceStroke } from './geometry';
import type { Stroke } from './types';

type Props = {
  /** 다 그린 선 (그린 순서대로) */
  strokes: readonly Stroke[];
  pen: Pen;
  disabled?: boolean;
  /** 선 하나를 다 그림 */
  onStrokeEnd: (stroke: Stroke) => void;
  style?: StyleProp<ViewStyle>;
};

type Size = { width: number; height: number };

/**
 * 손가락으로 그리는 캔버스 (Figma Shared Canvas 138:454에서 가져온 모양).
 * 그리는 중인 내 선은 UI 스레드에서 바로 그리고, 다 그리면 `onStrokeEnd`로 넘깁니다.
 * 좌표는 0~1로 저장해서 화면 크기가 달라도 같은 그림이 됩니다.
 */
export function DrawingCanvas({ strokes, pen, disabled, onStrokeEnd, style }: Props) {
  const [size, setSize] = useState<Size | null>(null);
  const sizeSv = useSharedValue<Size>({ width: 1, height: 1 });
  const livePoints = useSharedValue<number[]>([]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
    sizeSv.set({ width, height });
  };

  // ── JS 쪽 기록: 좌표를 모아 두었다가, 끝나면 선으로 넘김 ──
  const penRef = useRef(pen);
  const endRef = useRef(onStrokeEnd);
  useEffect(() => {
    penRef.current = pen;
    endRef.current = onStrokeEnd;
  });

  const current = useRef<Stroke | null>(null);
  /** 화면에 그려 둔 선을 실제 선 목록이 받아 주면 지움 */
  const handedOver = useRef<string | null>(null);

  const begin = useCallback((x: number, y: number) => {
    const { color, width, erase } = penRef.current;
    current.current = { id: uid(), color, width, erase, points: [x, y] };
  }, []);

  const move = useCallback((x: number, y: number) => {
    current.current?.points.push(x, y);
  }, []);

  const end = useCallback(() => {
    const stroke = current.current;
    if (!stroke) return;
    current.current = null;
    handedOver.current = stroke.id;
    endRef.current(stroke);
  }, []);

  useEffect(() => {
    const id = handedOver.current;
    if (id && strokes.some((s) => s.id === id)) {
      handedOver.current = null;
      livePoints.set([]);
    }
  }, [strokes, livePoints]);

  // ── 제스처 (UI 스레드) ──
  const pan = usePanGesture({
    enabled: !disabled,
    minDistance: 0,
    maxPointers: 1,
    onBegin: (e) => {
      'worklet';
      const x = clamp01(e.x / sizeSv.get().width);
      const y = clamp01(e.y / sizeSv.get().height);
      livePoints.set([x, y]);
      scheduleOnRN(begin, x, y);
    },
    onUpdate: (e) => {
      'worklet';
      const x = clamp01(e.x / sizeSv.get().width);
      const y = clamp01(e.y / sizeSv.get().height);
      const pts = livePoints.get();
      const n = pts.length;
      if (
        n >= 2 &&
        Math.hypot(x - pts[n - 2], (y - pts[n - 1]) * (sizeSv.get().height / sizeSv.get().width)) <
          MIN_POINT_GAP
      ) {
        return;
      }
      livePoints.modify((v) => {
        'worklet';
        v.push(x, y);
        return v;
      });
      scheduleOnRN(move, x, y);
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(end);
    },
  });

  const livePath = useDerivedValue(() => {
    const b = Skia.PathBuilder.Make();
    traceStroke(b, livePoints.get(), sizeSv.get().width, sizeSv.get().height);
    return b.build();
  });

  const w = size?.width ?? 0;
  const h = size?.height ?? 0;

  return (
    <View style={[styles.frame, style]} onLayout={onLayout}>
      <GestureDetector gesture={pan}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          {size ? (
            <Canvas style={StyleSheet.absoluteFill}>
              <Grid width={w} height={h} />
              {/* 지우개가 모눈은 지우지 않도록 선은 한 겹에 모아 그림 */}
              <Group layer>
                {strokes.map((s) => (
                  <StrokePath key={s.id} stroke={s} width={w} height={h} />
                ))}
                <Path
                  path={livePath}
                  style="stroke"
                  strokeWidth={strokePixelWidth(pen, w)}
                  strokeCap="round"
                  strokeJoin="round"
                  color={pen.erase ? '#000000' : pen.color}
                  blendMode={pen.erase ? 'clear' : 'srcOver'}
                />
              </Group>
            </Canvas>
          ) : null}
        </View>
      </GestureDetector>
    </View>
  );
}

const StrokePath = memo(function StrokePath({
  stroke,
  width,
  height,
}: {
  stroke: Stroke;
  width: number;
  height: number;
}) {
  const path = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    traceStroke(b, stroke.points, width, height);
    return b.build();
  }, [stroke.points, width, height]);

  return (
    <Path
      path={path}
      style="stroke"
      strokeWidth={strokePixelWidth(stroke, width)}
      strokeCap="round"
      strokeJoin="round"
      color={stroke.erase ? '#000000' : stroke.color}
      blendMode={stroke.erase ? 'clear' : 'srcOver'}
    />
  );
});

/** 모눈 (Figma: 20px 간격, #E6EDF6) */
const Grid = memo(function Grid({ width, height }: Size) {
  const path = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let x = GRID_SIZE - 0.5; x < width; x += GRID_SIZE) {
      p.moveTo(x, 0);
      p.lineTo(x, height);
    }
    for (let y = GRID_SIZE - 0.5; y < height; y += GRID_SIZE) {
      p.moveTo(0, y);
      p.lineTo(width, y);
    }
    return p.build();
  }, [width, height]);

  return <Path path={path} style="stroke" strokeWidth={1} color={colors.canvasGrid} />;
});

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: 6,
  },
});
