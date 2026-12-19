import type { ImageSource } from 'expo-image';

/**
 * 마스코트 에셋 맵. `Mascot`이 쓰는 이미지는 모두 여기서만 가져온다.
 * 지금은 표정별 전용 이미지가 없어서 모든 포즈가 알콩이 한 장을 쓰고, 표정 차이는 코드(애니메이션·장식)로 낸다.
 * 디자이너가 표정별 에셋을 주면 아래 `MASCOT_IMAGES`의 값만 바꾸면 된다.
 *
 * 기분 얼굴(assets/images/moods)은 동그란 얼굴이라 캐릭터 얼굴과 겹쳐 어색해서 조합하지 않았다.
 */
export const MASCOT_POSES = ['hello', 'cheer', 'think', 'sleep', 'worry', 'celebrate'] as const;

export type MascotPose = (typeof MASCOT_POSES)[number];

const ALKONG: ImageSource = require('@/assets/images/characters/alkong.png');

export const MASCOT_IMAGES: Record<MascotPose, ImageSource> = {
  hello: ALKONG,
  cheer: ALKONG,
  think: ALKONG,
  sleep: ALKONG,
  worry: ALKONG,
  celebrate: ALKONG,
};

/** 스크린 리더에 읽어 줄 설명 */
export const MASCOT_LABELS: Record<MascotPose, string> = {
  hello: '인사하는 알콩이',
  cheer: '응원하는 알콩이',
  think: '고민하는 알콩이',
  sleep: '졸린 알콩이',
  worry: '걱정하는 알콩이',
  celebrate: '축하하는 알콩이',
};
