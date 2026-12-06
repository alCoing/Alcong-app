import type { FC } from 'react';
import type { SvgProps } from 'react-native-svg';

import Hooray from '@/assets/images/stickers/hooray.svg';
import Hug from '@/assets/images/stickers/hug.svg';
import Love from '@/assets/images/stickers/love.svg';
import Meal from '@/assets/images/stickers/meal.svg';
import Miss from '@/assets/images/stickers/miss.svg';
import Poke from '@/assets/images/stickers/poke.svg';
import Sleep from '@/assets/images/stickers/sleep.svg';
import Sorry from '@/assets/images/stickers/sorry.svg';

export type StickerDef = { id: string; label: string; Svg: FC<SvgProps> };

/**
 * 알콩 스티커 8종 (Figma 141:205). 원본 80×70.
 * 메시지에는 id만 저장하므로 id는 바꾸지 마세요.
 */
export const STICKERS: readonly StickerDef[] = [
  { id: 'love', label: '사랑해', Svg: Love },
  { id: 'miss', label: '보고싶어', Svg: Miss },
  { id: 'hug', label: '꼬옥', Svg: Hug },
  { id: 'meal', label: '밥 먹었어?', Svg: Meal },
  { id: 'sleep', label: '잘 자', Svg: Sleep },
  { id: 'sorry', label: '미안해', Svg: Sorry },
  { id: 'hooray', label: '만세!', Svg: Hooray },
  { id: 'poke', label: '콕!', Svg: Poke },
];

export const STICKER_SIZE = { width: 80, height: 70 } as const;

export function findSticker(id: string | undefined): StickerDef | undefined {
  return STICKERS.find((s) => s.id === id);
}
