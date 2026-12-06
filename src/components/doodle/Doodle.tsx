import type { FC } from 'react';
import type { SvgProps } from 'react-native-svg';

import AttachDrawing from '@/assets/images/doodles/attach-drawing.svg';
import AttachPhoto from '@/assets/images/doodles/attach-photo.svg';
import AttachSticker from '@/assets/images/doodles/attach-sticker.svg';
import Disconnect from '@/assets/images/doodles/disconnect.svg';
import EggArrived from '@/assets/images/doodles/egg-arrived.svg';
import Logout from '@/assets/images/doodles/logout.svg';
import OurPhoto from '@/assets/images/doodles/our-photo.svg';
import Oops from '@/assets/images/doodles/oops.svg';
import Thinking from '@/assets/images/doodles/thinking.svg';
import Waiting from '@/assets/images/doodles/waiting.svg';
import Withdraw from '@/assets/images/doodles/withdraw.svg';

/** 손그림 일러스트 목록 — Figma 노드와 원본 크기 */
const DOODLES = {
  /** 상대를 기다리는 중 (136:24) */
  waiting: { Svg: Waiting, width: 140, height: 150 },
  /** 고민 중 (136:68) */
  thinking: { Svg: Thinking, width: 160, height: 170 },
  /** 아이쿠 — 만료 코드 (136:116) */
  oops: { Svg: Oops, width: 160, height: 170 },
  /** 둘에게 알이 도착 (136:194) */
  eggArrived: { Svg: EggArrived, width: 362, height: 270 },
  /** 연결 해제 확인 (143:626) */
  disconnect: { Svg: Disconnect, width: 140, height: 110 },
  /** 로그아웃 확인 (143:779) */
  logout: { Svg: Logout, width: 140, height: 110 },
  /** 회원 탈퇴 확인 (143:921) */
  withdraw: { Svg: Withdraw, width: 140, height: 110 },
  /** 채팅 첨부: 사진 (141:187) */
  attachPhoto: { Svg: AttachPhoto, width: 60, height: 56 },
  /** 채팅 첨부: 그림 (141:192) */
  attachDrawing: { Svg: AttachDrawing, width: 60, height: 56 },
  /** 채팅 첨부: 스티커 (141:199) */
  attachSticker: { Svg: AttachSticker, width: 60, height: 56 },
  /** 홈 우리 사진 자리 (130:70 아래) */
  ourPhoto: { Svg: OurPhoto, width: 130, height: 96 },
} satisfies Record<string, { Svg: FC<SvgProps>; width: number; height: number }>;

export type DoodleName = keyof typeof DOODLES;

type Props = {
  name: DoodleName;
  /** 가로 크기. 세로는 원본 비율로 맞춤 (기본 원본 크기) */
  width?: number;
};

/** 손그림 일러스트 (SVG). 장식용이라 스크린 리더에서는 숨깁니다. */
export function Doodle({ name, width }: Props) {
  const d = DOODLES[name];
  const w = width ?? d.width;
  return (
    <d.Svg
      width={w}
      height={(w / d.width) * d.height}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
