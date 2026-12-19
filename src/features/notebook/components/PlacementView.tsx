import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/mascot/Mascot';
import { sortByZ } from '@/lib/placement';
import type { PageAttachment, PagePlacement } from '@/types';

import { placementBase } from '../decor';
import { stickerById } from '../stickers';

/** 꾸밈 하나의 그림 (스티커 또는 손그림). 크기는 부모가 정한다 */
export function PlacementContent({
  placement,
  attachments,
  size,
}: {
  placement: Pick<PagePlacement, 'kind' | 'refId'>;
  attachments: readonly PageAttachment[];
  /** 기본 크기(배율 1) */
  size: { w: number; h: number };
}) {
  if (placement.kind === 'drawing') {
    const uri = attachments.find((a) => a.id === placement.refId)?.uri;
    return uri ? (
      <Image
        source={uri}
        contentFit="contain"
        style={StyleSheet.absoluteFill}
        accessibilityLabel="손그림"
      />
    ) : null;
  }
  const def = stickerById(placement.refId);
  if (!def) return null;
  if (def.kind === 'mascot') return <Mascot pose={def.pose} size={size.w} still />;
  return <def.Icon width={size.w} height={size.h} accessibilityLabel={def.label} />;
}

/**
 * 읽기 전용 꾸밈 층. 수첩 탭의 페이지와 꾸미기 화면 밖의 모든 곳이 쓴다.
 * 터치를 받지 않아서 아래 한마디 포스트잇을 그대로 누를 수 있다.
 */
export function PlacementLayer({
  placements,
  attachments,
  width,
  height,
}: {
  placements: readonly PagePlacement[];
  attachments: readonly PageAttachment[];
  width: number;
  height: number;
}) {
  if (placements.length === 0) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {sortByZ(placements).map((p) => {
        const base = placementBase(p, attachments, width);
        return (
          <View
            key={p.id}
            style={{
              position: 'absolute',
              left: p.x * width - base.w / 2,
              top: p.y * height - base.h / 2,
              width: base.w,
              height: base.h,
              zIndex: p.z + 1,
              transform: [{ rotate: `${p.rotation}rad` }, { scale: p.scale }],
            }}>
            <PlacementContent placement={p} attachments={attachments} size={base} />
          </View>
        );
      })}
    </View>
  );
}
