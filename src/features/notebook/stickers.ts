/**
 * 수첩 스티커 세트: 알콩이 포즈 6종(마스코트 에셋 재사용) + 간단한 그림 스티커 10종(`assets/icons/sticker-*.svg`).
 * id는 `lib/stickerIds.ts`(서버 카탈로그 시드와 맞출 값)가 정하고, 여기서는 모양과 기본 크기를 정한다.
 */
import type { FC } from 'react';
import type { SvgProps } from 'react-native-svg';

import BubbleIcon from '@/assets/icons/sticker-bubble.svg';
import CloudIcon from '@/assets/icons/sticker-cloud.svg';
import CloverIcon from '@/assets/icons/sticker-clover.svg';
import FlowerIcon from '@/assets/icons/sticker-flower.svg';
import HeartIcon from '@/assets/icons/sticker-heart.svg';
import NoteIcon from '@/assets/icons/sticker-note.svg';
import SparkleIcon from '@/assets/icons/sticker-sparkle.svg';
import StarIcon from '@/assets/icons/sticker-star.svg';
import SunIcon from '@/assets/icons/sticker-sun.svg';
import TapeIcon from '@/assets/icons/sticker-tape.svg';
import { MASCOT_LABELS, type MascotPose } from '@/components/mascot/assets';
import { ICON_STICKER_IDS, MASCOT_STICKER_IDS, type StickerId } from '@/lib/stickerIds';

export type StickerDef =
  | {
      id: StickerId;
      kind: 'mascot';
      label: string;
      pose: MascotPose;
      /** 기본 크기: 페이지 폭 대비 한 변 */
      size: number;
    }
  | {
      id: StickerId;
      kind: 'icon';
      label: string;
      Icon: FC<SvgProps>;
      size: number;
    };

const ICONS: Record<(typeof ICON_STICKER_IDS)[number], { label: string; Icon: FC<SvgProps> }> = {
  heart: { label: '하트', Icon: HeartIcon },
  star: { label: '별', Icon: StarIcon },
  flower: { label: '꽃', Icon: FlowerIcon },
  tape: { label: '마스킹 테이프', Icon: TapeIcon },
  bubble: { label: '말풍선', Icon: BubbleIcon },
  sparkle: { label: '반짝이', Icon: SparkleIcon },
  cloud: { label: '구름', Icon: CloudIcon },
  sun: { label: '해', Icon: SunIcon },
  note: { label: '음표', Icon: NoteIcon },
  clover: { label: '네잎클로버', Icon: CloverIcon },
};

/** 알콩이는 크게, 작은 그림 스티커는 작게 붙는다 */
const MASCOT_SIZE = 0.3;
const ICON_SIZE = 0.2;

export const STICKERS: readonly StickerDef[] = [
  ...MASCOT_STICKER_IDS.map((id): StickerDef => {
    const pose = id.replace('mascot-', '') as MascotPose;
    return { id, kind: 'mascot', label: MASCOT_LABELS[pose], pose, size: MASCOT_SIZE };
  }),
  ...ICON_STICKER_IDS.map((id): StickerDef => ({
    id,
    kind: 'icon',
    ...ICONS[id],
    size: ICON_SIZE,
  })),
];

const BY_ID = new Map(STICKERS.map((s) => [s.id as string, s]));

export const stickerById = (id: string): StickerDef | undefined => BY_ID.get(id);
