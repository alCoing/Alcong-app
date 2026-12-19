import Svg, { Circle, Path } from 'react-native-svg';

import type { MascotPose } from '@/components/mascot/assets';
import { colors } from '@/theme';

type Props = { size: number };

const STROKE = colors.line;

/** 손으로 그은 듯한 둥근 선 */
const line = {
  stroke: STROKE,
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** 별 모양 반짝이 (중심 cx, cy, 반지름 r) */
function sparkle(cx: number, cy: number, r: number) {
  const k = r * 0.28;
  return `M${cx} ${cy - r} Q${cx + k} ${cy - k} ${cx + r} ${cy} Q${cx + k} ${cy + k} ${cx} ${cy + r} Q${cx - k} ${cy + k} ${cx - r} ${cy} Q${cx - k} ${cy - k} ${cx} ${cy - r}Z`;
}

/** 포즈마다 캐릭터 둘레에 얹는 장식. 100×100 좌표계라서 size에 맞게 늘어난다 */
function Shapes({ pose }: { pose: MascotPose }) {
  switch (pose) {
    case 'hello':
      // 손 흔드는 느낌의 바람 선
      return (
        <>
          <Path d="M82 38 Q90 44 82 52" fill="none" {...line} />
          <Path d="M89 33 Q99 44 89 57" fill="none" {...line} />
        </>
      );
    case 'cheer':
      // 파이팅 느낌의 방사선
      return (
        <>
          <Path d="M86 14 L92 6" fill="none" {...line} />
          <Path d="M92 26 L100 24" fill="none" {...line} />
          <Path d="M14 14 L8 6" fill="none" {...line} />
          <Path d="M8 26 L0 24" fill="none" {...line} />
        </>
      );
    case 'think':
      // 물음표와 생각 방울
      return (
        <>
          <Path d="M78 10 Q78 2 86 2 Q94 2 94 10 Q94 16 86 20 L86 25" fill="none" {...line} />
          <Circle cx={86} cy={33} r={2.4} fill={STROKE} />
          <Circle cx={72} cy={22} r={2} fill="none" {...line} strokeWidth={2} />
        </>
      );
    case 'sleep':
      // zzz
      return (
        <>
          <Path d="M70 24 H80 L70 36 H80" fill="none" {...line} strokeWidth={2.6} />
          <Path d="M84 6 H92 L84 16 H92" fill="none" {...line} strokeWidth={2.2} />
        </>
      );
    case 'worry':
      // 땀방울과 걱정 선
      return (
        <>
          <Path
            d="M82 18 Q76 28 82 32 Q88 28 82 18Z"
            fill={colors.sky}
            {...line}
            strokeWidth={2.4}
          />
          <Path d="M16 20 L26 24" fill="none" {...line} strokeWidth={2.4} />
          <Path d="M10 30 L22 31" fill="none" {...line} strokeWidth={2.4} />
        </>
      );
    case 'celebrate':
      // 반짝이와 색종이
      return (
        <>
          <Path d={sparkle(84, 18, 11)} fill={colors.highlight} {...line} strokeWidth={2} />
          <Path d={sparkle(14, 30, 8)} fill={colors.primaryLight} {...line} strokeWidth={2} />
          <Circle cx={92} cy={46} r={3} fill={colors.primary} />
          <Circle cx={6} cy={12} r={3} fill={colors.leaf} />
          <Path
            d="M24 6 L30 12"
            fill="none"
            stroke={colors.primary}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </>
      );
  }
}

export function MascotDecoration({ pose, size }: Props & { pose: MascotPose }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" pointerEvents="none">
      <Shapes pose={pose} />
    </Svg>
  );
}
