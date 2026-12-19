import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Polaroid } from '@/components/ui/Polaroid';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { formatTime } from '@/lib/time';
import { colors, radius, spacing } from '@/theme';
import type { DatePhoto } from '@/types';

type Props = {
  photos: DatePhoto[];
  /** 누른 사진의 순서 (이 목록 안에서) */
  onPressPhoto: (index: number) => void;
  size?: number;
};

/**
 * 사진을 폴라로이드로 가로로 늘어놓은 줄. 누가 찍었는지와 촬영 시각을 적고,
 * 위치를 경로로 추정한 사진은 점선 테두리와 "추정" 표시를 붙인다.
 */
export function PhotoStrip({ photos, onPressPhoto, size = 120 }: Props) {
  const partnerName = usePartnerName();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}>
      {photos.map((p, i) => (
        <View key={p.id}>
          <Polaroid
            image={p.uri}
            caption={p.author === 'me' ? '나' : partnerName}
            date={formatTime(p.takenAt)}
            size={size}
            onPress={() => onPressPhoto(i)}
            style={p.locationEstimated ? styles.estimatedFrame : undefined}
          />
          {p.locationEstimated ? (
            <View style={styles.badge} pointerEvents="none">
              <AppText variant="footnote" color="white">
                추정
              </AppText>
            </View>
          ) : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xs, paddingVertical: spacing.xxs },
  estimatedFrame: { borderStyle: 'dashed', borderColor: colors.primary },
  badge: {
    position: 'absolute',
    top: 4,
    left: 4,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
});
