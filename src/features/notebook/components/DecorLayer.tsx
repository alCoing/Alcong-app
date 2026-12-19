import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useRotationGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { borderWidth, colors } from '@/theme';
import {
  applyGesture,
  clampTransform,
  hitTest,
  sortByZ,
  type HitBox,
  type Transform,
} from '@/lib/placement';
import type { PageAttachment, PagePlacement } from '@/types';

import { buildHitBoxes, placementBase } from '../decor';
import { PlacementContent } from './PlacementView';

type Props = {
  placements: readonly PagePlacement[];
  attachments: readonly PageAttachment[];
  width: number;
  height: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** 끌기·확대·회전이 끝났을 때 최종 값 */
  onCommit: (id: string, t: Transform) => void;
};

type Live = {
  selId: SharedValue<string | null>;
  x: SharedValue<number>;
  y: SharedValue<number>;
  rotation: SharedValue<number>;
  scale: SharedValue<number>;
};

/**
 * 꾸미기 화면의 꾸밈 층. 페이지 전체에 걸친 제스처 하나가 "선택된 꾸밈"을 움직인다.
 * - 한 손가락 끌기: 이동 (꾸밈을 누르면 바로 선택), 두 손가락 벌리기: 크기, 두 손가락 비틀기: 회전 (동시에)
 * - 꾸밈을 한 번 누르면 선택, 빈 곳을 누르면 선택 해제
 * 제스처 중 값은 UI 스레드의 공유 값으로만 바꾸고(선택된 꾸밈만 이 값을 읽음), 끝났을 때 JS에 한 번 알린다.
 */
export function DecorLayer({
  placements,
  attachments,
  width,
  height,
  selectedId,
  onSelect,
  onCommit,
}: Props) {
  const selId = useSharedValue<string | null>(selectedId);
  const x = useSharedValue(0.5);
  const y = useSharedValue(0.5);
  const rotation = useSharedValue(0);
  const scale = useSharedValue(1);
  const boxes = useSharedValue<HitBox[]>([]);
  const lookup = useSharedValue<Record<string, Transform>>({});
  const widthSv = useSharedValue(width);
  const heightSv = useSharedValue(height);
  const panStart = useSharedValue({ x: 0.5, y: 0.5 });
  const pinchStart = useSharedValue(1);
  const rotateStart = useSharedValue(0);
  const live: Live = { selId, x, y, rotation, scale };

  // 눌러 보기 상자와 각 꾸밈의 값을 UI 스레드로 보낸다
  useEffect(() => {
    boxes.set(buildHitBoxes(placements, attachments, width, height));
    const table: Record<string, Transform> = {};
    for (const p of placements) {
      table[p.id] = { x: p.x, y: p.y, rotation: p.rotation, scale: p.scale };
    }
    lookup.set(table);
    widthSv.set(width);
    heightSv.set(height);
  }, [placements, attachments, width, height, boxes, lookup, widthSv, heightSv]);

  // 선택이 JS 쪽에서 바뀌었을 때 (스티커를 새로 붙임, 삭제, 선택 해제) 공유 값을 맞춘다
  useEffect(() => {
    selId.set(selectedId);
    const p = placements.find((q) => q.id === selectedId);
    if (p) {
      x.set(p.x);
      y.set(p.y);
      rotation.set(p.rotation);
      scale.set(p.scale);
    }
  }, [selectedId, placements, selId, x, y, rotation, scale]);

  const select = (id: string | null) => {
    'worklet';
    if (id !== null) {
      const t = lookup.get()[id];
      if (t) {
        x.set(t.x);
        y.set(t.y);
        rotation.set(t.rotation);
        scale.set(t.scale);
      }
    }
    if (selId.get() !== id) {
      selId.set(id);
      scheduleOnRN(onSelect, id);
    }
  };

  const commit = () => {
    'worklet';
    const id = selId.get();
    if (id === null) return;
    const t = clampTransform({
      x: x.get(),
      y: y.get(),
      rotation: rotation.get(),
      scale: scale.get(),
    });
    scheduleOnRN(onCommit, id, t);
  };

  const pan = usePanGesture({
    onBegin: (e) => {
      'worklet';
      const hit = hitTest(boxes.get(), e.x, e.y);
      if (hit !== null) select(hit);
      panStart.set({ x: x.get(), y: y.get() });
    },
    onUpdate: (e) => {
      'worklet';
      if (selId.get() === null) return;
      const t = applyGesture(
        { x: panStart.get().x, y: panStart.get().y, rotation: rotation.get(), scale: scale.get() },
        {
          dx: e.translationX / widthSv.get(),
          dy: e.translationY / heightSv.get(),
          scale: 1,
          rotation: 0,
        },
      );
      x.set(t.x);
      y.set(t.y);
    },
    onFinalize: () => {
      'worklet';
      commit();
    },
  });

  const pinch = usePinchGesture({
    onBegin: () => {
      'worklet';
      pinchStart.set(scale.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (selId.get() === null) return;
      scale.set(
        clampTransform({ x: 0, y: 0, rotation: 0, scale: pinchStart.get() * e.scale }).scale,
      );
    },
    onFinalize: () => {
      'worklet';
      commit();
    },
  });

  const rotate = useRotationGesture({
    onBegin: () => {
      'worklet';
      rotateStart.set(rotation.get());
    },
    onUpdate: (e) => {
      'worklet';
      if (selId.get() === null) return;
      rotation.set(rotateStart.get() + e.rotation);
    },
    onFinalize: () => {
      'worklet';
      commit();
    },
  });

  // 가만히 눌렀다 뗀 곳에 꾸밈이 없으면 선택 해제
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      select(hitTest(boxes.get(), e.x, e.y));
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch, rotate, tap);
  const sorted = useMemo(() => sortByZ(placements), [placements]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={StyleSheet.absoluteFill} collapsable={false}>
        {sorted.map((p) => (
          <DecorItem
            key={p.id}
            placement={p}
            attachments={attachments}
            pageWidth={width}
            pageHeight={height}
            live={live}
          />
        ))}
      </View>
    </GestureDetector>
  );
}

function DecorItem({
  placement: p,
  attachments,
  pageWidth,
  pageHeight,
  live,
}: {
  placement: PagePlacement;
  attachments: readonly PageAttachment[];
  pageWidth: number;
  pageHeight: number;
  live: Live;
}) {
  const base = placementBase(p, attachments, pageWidth);
  const { selId, x, y, rotation, scale } = live;

  const style = useAnimatedStyle(() => {
    // 선택된 꾸밈은 제스처가 바꾸는 공유 값을, 나머지는 저장된 값을 쓴다
    const on = selId.get() === p.id;
    const cx = (on ? x.get() : p.x) * pageWidth;
    const cy = (on ? y.get() : p.y) * pageHeight;
    const rot = on ? rotation.get() : p.rotation;
    const sc = on ? scale.get() : p.scale;
    return {
      left: cx - base.w / 2,
      top: cy - base.h / 2,
      transform: [{ rotate: `${rot}rad` }, { scale: sc }],
    };
  });
  const frameStyle = useAnimatedStyle(() => ({ opacity: selId.get() === p.id ? 1 : 0 }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.item, { width: base.w, height: base.h, zIndex: p.z + 1 }, style]}>
      <PlacementContent placement={p} attachments={attachments} size={base} />
      <Animated.View style={[styles.frame, frameStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  item: { position: 'absolute' },
  frame: {
    position: 'absolute',
    left: -4,
    right: -4,
    top: -4,
    bottom: -4,
    borderWidth: borderWidth.hairline,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: 6,
  },
});
