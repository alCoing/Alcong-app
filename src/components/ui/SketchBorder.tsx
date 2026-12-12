import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { sketchRectPath } from '@/components/ui/sketch';
import { colors, type ColorToken } from '@/theme';

type Props = {
  /** 부모의 borderRadius와 같은 값 */
  radius: number;
  color?: ColorToken;
  strokeWidth?: number;
  /** 같은 모양이 필요 없으면 다르게 줘서 카드마다 손맛이 다르게 */
  seed?: number;
  dashed?: boolean;
};

/**
 * 부모 안쪽을 덮는, 손으로 그린 듯 흔들리는 테두리 (선을 두 번 겹쳐 그림).
 * 부모는 `position: 'relative'`(기본)이고, 자체 borderWidth는 0이어야 합니다.
 * 터치는 통과합니다.
 */
export function SketchBorder({
  radius,
  color = 'line',
  strokeWidth = 1.6,
  seed = 7,
  dashed = false,
}: Props) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const inset = strokeWidth + 0.5;

  const paths = useMemo(() => {
    if (!size || size.w <= inset * 2 || size.h <= inset * 2) return null;
    const w = size.w - inset * 2;
    const h = size.h - inset * 2;
    return [
      sketchRectPath(w, h, radius - inset, seed),
      sketchRectPath(w, h, radius - inset, seed + 101, 1.3),
    ];
  }, [size, radius, seed, inset]);

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize((prev) =>
          prev && Math.abs(prev.w - width) < 0.5 && Math.abs(prev.h - height) < 0.5
            ? prev
            : { w: width, h: height },
        );
      }}>
      {size && paths ? (
        <Svg width={size.w} height={size.h}>
          <G transform={`translate(${inset} ${inset})`}>
            <Path
              d={paths[0]}
              fill="none"
              stroke={colors[color]}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={dashed ? '6 5' : undefined}
            />
            {dashed ? null : (
              <Path
                d={paths[1]}
                fill="none"
                stroke={colors[color]}
                strokeWidth={strokeWidth * 0.6}
                strokeOpacity={0.45}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </G>
        </Svg>
      ) : null}
    </View>
  );
}
