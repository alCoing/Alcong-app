import { Canvas, Circle, Group, Path, Skia } from '@shopify/react-native-skia';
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

import { Chip } from '@/components/ui/Chip';
import { uid } from '@/lib/id';
import { borderWidth, colors } from '@/theme';
import type { Stroke, StrokeChunk } from '@/types';

import { CHUNK_MS, GRID_SIZE, MIN_POINT_GAP, type Pen } from './constants';
import { clamp01, strokePixelWidth, traceStroke } from './geometry';

export type PartnerCursor = { x: number; y: number; color: string };

type Props = {
  /** 다 그린 선 (나와 상대 모두, 그린 순서대로) */
  strokes: readonly Stroke[];
  /** 상대가 지금 그리고 있는 선 */
  liveStrokes?: readonly Stroke[];
  /** 상대 펜 위치 */
  cursor?: PartnerCursor | null;
  /** 상대 펜 옆에 붙는 이름 (Figma 138:491) */
  cursorLabel?: string;
  pen: Pen;
  disabled?: boolean;
  /** 그리는 중인 선 조각 (CHUNK_MS마다, 마지막 조각은 done) */
  onStrokeChunk?: (chunk: StrokeChunk) => void;
  /** 선 하나를 다 그림 */
  onStrokeEnd: (stroke: Stroke) => void;
  style?: StyleProp<ViewStyle>;
};

type Size = { width: number; height: number };

/**
 * 손가락으로 그리는 캔버스 (Figma Shared Canvas 138:454).
 * 그리는 중인 내 선은 UI 스레드에서 바로 그리고, 다 그리면 `onStrokeEnd`로 넘깁니다.
 * 좌표는 0~1로 저장해서 화면 크기가 달라도 같은 그림이 됩니다.
 */
export function DrawingCanvas({
  strokes,
  liveStrokes,
  cursor,
  cursorLabel,
  pen,
  disabled,
  onStrokeChunk,
  onStrokeEnd,
  style,
}: Props) {
  const [size, setSize] = useState<Size | null>(null);
  const sizeSv = useSharedValue<Size>({ width: 1, height: 1 });
  const livePoints = useSharedValue<number[]>([]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
    sizeSv.set({ width, height });
  };

  // ── JS 쪽 기록: 좌표를 모아 CHUNK_MS마다 보내고, 끝나면 선으로 넘김 ──
  const penRef = useRef(pen);
  const chunkRef = useRef(onStrokeChunk);
  const endRef = useRef(onStrokeEnd);
  useEffect(() => {
    penRef.current = pen;
    chunkRef.current = onStrokeChunk;
    endRef.current = onStrokeEnd;
  });

  const current = useRef<{ stroke: Stroke; sent: number } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  /** 화면에 그려 둔 선을 실제 선 목록이 받아 주면 지움 */
  const handedOver = useRef<string | null>(null);

  const flush = useCallback((done: boolean) => {
    const cur = current.current;
    if (!cur) return;
    const points = cur.stroke.points.slice(cur.sent);
    if (points.length === 0 && !done) return;
    cur.sent = cur.stroke.points.length;
    const { id, author, color, width, erase } = cur.stroke;
    chunkRef.current?.({ strokeId: id, author, color, width, erase, points, done });
  }, []);

  const begin = useCallback(
    (x: number, y: number) => {
      const { color, width, erase } = penRef.current;
      current.current = {
        stroke: { id: uid(), author: 'me', color, width, erase, points: [x, y] },
        sent: 0,
      };
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(() => flush(false), CHUNK_MS);
    },
    [flush],
  );

  const move = useCallback((x: number, y: number) => {
    current.current?.stroke.points.push(x, y);
  }, []);

  const end = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const cur = current.current;
    if (!cur) return;
    flush(true);
    current.current = null;
    handedOver.current = cur.stroke.id;
    endRef.current(cur.stroke);
  }, [flush]);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );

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
                {liveStrokes?.map((s) => (
                  <StrokePath key={`live-${s.id}`} stroke={s} width={w} height={h} />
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
              {cursor ? (
                <Circle cx={cursor.x * w} cy={cursor.y * h} r={5} color={cursor.color} />
              ) : null}
            </Canvas>
          ) : null}
        </View>
      </GestureDetector>
      {cursor && cursorLabel && size ? (
        <View
          pointerEvents="none"
          style={[
            styles.cursorLabel,
            { left: Math.min(cursor.x * w + 8, w - 56), top: Math.min(cursor.y * h + 8, h - 28) },
          ]}>
          <Chip tone="pinkTexture" height={22} textVariant="footnote">
            {cursorLabel}
          </Chip>
        </View>
      ) : null}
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
  cursorLabel: {
    position: 'absolute',
  },
});
