import { Image } from 'expo-image';
import type { FC } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { SvgProps } from 'react-native-svg';

import Lamp from '@/assets/images/room/lamp.svg';
import Sofa from '@/assets/images/room/sofa.svg';
import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { Pet, RoomItem } from '@/types';

import { PetFigure } from './PetFigure';

type Props = {
  pet: Pet;
  /** 벽 액자에 걸 그림 (왼쪽부터) */
  frames: readonly string[];
  /** 걸 그림이 하나도 없을 때 (불러온 뒤에만 켜기) 첫 액자 자리에 안내 */
  emptyWall?: boolean;
  items: readonly RoomItem[];
  bounceKey: number;
  onPressFrame: (index: number) => void;
};

/** Figma 기준 크기 (Pet Room 131:290: 362×330, 벽 230 + 바닥 100) */
const BASE_W = 362;
const BASE_H = 330;
const WALL_H = 230;
const STRIPE_GAP = 24;

/** 놓을 수 있는 가구 그림. 러그는 바닥 타원으로 그림 */
const FURNITURE: Record<string, { Svg: FC<SvgProps>; left: number; top: number }> = {
  lamp: { Svg: Lamp, left: 4, top: 168 },
  sofa: { Svg: Sofa, left: 258, top: 186 },
};

/** 콩떡의 방 (Figma 131:290): 줄무늬 벽, 액자, 바닥, 러그, 가구, 펫 */
export function PetRoom({ pet, frames, items, bounceKey, onPressFrame, emptyWall = false }: Props) {
  const { width: screenW } = useWindowDimensions();
  const width = Math.min(screenW - spacing.screen * 2, 480);
  const s = width / BASE_W;
  const placed = items.filter((i) => i.placed);
  const has = (id: string) => placed.some((i) => i.id === id);

  return (
    <View style={[styles.room, { width, height: BASE_H * s }]}>
      <PencilTexture opacity={0.7} />
      {Array.from({ length: Math.ceil(BASE_W / STRIPE_GAP) }, (_, i) => (
        <View
          key={i}
          style={[styles.stripe, { left: i * STRIPE_GAP * s, width: 10 * s, height: WALL_H * s }]}
        />
      ))}
      <View style={[styles.floor, { top: WALL_H * s }]}>
        <PencilTexture opacity={0.7} />
      </View>

      {frames.map((image, i) => (
        <Pressable
          key={`${i}-${image.slice(-12)}`}
          accessibilityRole="imagebutton"
          accessibilityLabel={`액자 ${i + 1}, 눌러서 그림 넘겨보기`}
          onPress={() => onPressFrame(i)}
          style={[
            styles.frame,
            {
              left: (39 + i * 104) * s,
              top: 27 * s,
              width: 70 * s,
              height: 70 * s,
              padding: 6 * s,
            },
          ]}>
          <Image source={image} style={styles.frameImage} contentFit="contain" />
        </Pressable>
      ))}

      {emptyWall && frames.length === 0 ? (
        <View
          accessible
          accessibilityLabel="빈 액자. 그림을 주고받으면 여기 걸려요"
          style={[
            styles.frame,
            styles.emptyFrame,
            { left: 39 * s, top: 27 * s, width: 70 * s, height: 70 * s, padding: 4 * s },
          ]}>
          <AppText variant="footnote" color="inkFaint" align="center" numberOfLines={3}>
            그림을 주고받으면 여기 걸려요
          </AppText>
        </View>
      ) : null}

      {has('rug') ? (
        <View
          style={[
            styles.rug,
            {
              left: 86 * s,
              top: 262 * s,
              width: 190 * s,
              height: 44 * s,
              borderRadius: 95 * s,
            },
          ]}>
          <PencilTexture />
        </View>
      ) : null}

      {Object.entries(FURNITURE).map(([id, f]) =>
        has(id) ? (
          <f.Svg
            key={id}
            width={100 * s}
            height={70 * s}
            style={{ position: 'absolute', left: f.left * s, top: f.top * s }}
          />
        ) : null,
      )}

      <PetFigure
        pet={pet}
        width={118 * s}
        height={136 * s}
        bounceKey={bounceKey}
        style={{ position: 'absolute', left: 122 * s, top: 146 * s }}
      />

      {placed.length > 0 ? (
        <View style={[styles.chip, { top: 295 * s }]}>
          <AppText variant="footnote" numberOfLines={1}>
            {placed.length === 1
              ? `${placed[0].name} 배치 중`
              : `${placed[0].name} 외 ${placed.length - 1}개 배치 중`}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  room: {
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: radius.cardLarge,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.roomWall,
  },
  stripe: {
    position: 'absolute',
    top: 0,
    backgroundColor: colors.roomStripe,
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.roomFloor,
    borderTopWidth: 1.5,
    borderTopColor: colors.ink,
    overflow: 'hidden',
  },
  frame: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.polaroid,
  },
  frameImage: {
    flex: 1,
  },
  emptyFrame: {
    justifyContent: 'center',
    borderStyle: 'dashed',
    borderWidth: 1,
    backgroundColor: colors.paper,
  },
  rug: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: colors.rug,
  },
  chip: {
    position: 'absolute',
    alignSelf: 'center',
    height: 24,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
});
