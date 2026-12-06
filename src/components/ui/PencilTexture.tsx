import { Image, StyleSheet } from 'react-native';

const texture = require('@/assets/images/textures/pencil-scribble.png');

type Props = {
  /** Figma 기본값 0.45 */
  opacity?: number;
};

/**
 * 색이 칠해진 면 위에 겹치는 연필 낙서 텍스처 (Figma: 50×50 타일 반복, 불투명도 45%).
 * 부모에 `overflow: 'hidden'`과 borderRadius를 주면 모서리에 맞게 잘립니다.
 */
export function PencilTexture({ opacity = 0.45 }: Props) {
  return (
    <Image
      source={texture}
      resizeMode="repeat"
      style={[StyleSheet.absoluteFill, { opacity, pointerEvents: 'none' }]}
    />
  );
}
