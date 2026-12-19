import { Image } from 'expo-image';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { dateKey, formatDate } from '@/lib/date';
import { formatTime } from '@/lib/time';
import { colors, radius, spacing } from '@/theme';
import type { DatePhoto } from '@/types';

type Props = {
  photos: DatePhoto[];
  /** 처음 보여 줄 사진 순서. null이면 닫혀 있다 */
  index: number | null;
  onClose: () => void;
};

/**
 * 전체 화면 사진 보기. 좌우로 넘기고, 위 ✕로 닫는다. 아래에는 누가 찍었는지와 촬영 시각을 보여 준다.
 * 지도 화면과 타임라인 화면이 함께 쓴다 (`photos`만 넘기면 된다).
 */
export function PhotoViewer({ photos, index, onClose }: Props) {
  return (
    <Modal
      visible={index !== null && photos.length > 0}
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      {/* 열릴 때마다 새로 만들어서 시작 사진으로 바로 간다 */}
      {index !== null ? <ViewerBody photos={photos} start={index} onClose={onClose} /> : null}
    </Modal>
  );
}

function ViewerBody({
  photos,
  start,
  onClose,
}: {
  photos: DatePhoto[];
  start: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const partnerName = usePartnerName();
  const first = Math.min(Math.max(start, 0), photos.length - 1);
  const [current, setCurrent] = useState(first);

  const onScrollEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const next = Math.round(e.nativeEvent.contentOffset.x / width);
      setCurrent(Math.min(Math.max(next, 0), photos.length - 1));
    },
    [width, photos.length],
  );

  const photo = photos[current];

  return (
    <View style={styles.root}>
      <FlatList
        data={photos}
        keyExtractor={(p) => p.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={first}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={onScrollEnd}
        renderItem={({ item }) => (
          <View style={{ width }}>
            <Image
              source={item.uri}
              style={styles.image}
              contentFit="contain"
              transition={150}
              accessibilityLabel={`${item.author === 'me' ? '내가' : `${partnerName}님이`} 찍은 사진`}
            />
          </View>
        )}
      />

      <View style={[styles.top, { paddingTop: insets.top + spacing.xs }]} pointerEvents="box-none">
        <AppText color="white" variant="label">
          {current + 1} / {photos.length}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          hitSlop={12}
          onPress={onClose}
          style={styles.close}>
          <AppText variant="headline" color="white">
            ✕
          </AppText>
        </Pressable>
      </View>

      {photo ? (
        <View
          style={[styles.bottom, { paddingBottom: insets.bottom + spacing.md }]}
          pointerEvents="none">
          <View style={styles.badges}>
            <View style={[styles.who, photo.author === 'me' ? styles.whoMe : styles.whoPartner]}>
              <AppText variant="callout">{photo.author === 'me' ? '나' : partnerName}</AppText>
            </View>
            {photo.locationEstimated ? (
              <View style={styles.estimated}>
                <AppText variant="callout" color="white">
                  위치 추정
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText color="white">
            {formatDate(dateKey(photo.takenAt))} {formatTime(photo.takenAt)}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ink },
  image: { flex: 1 },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
  },
  close: { padding: spacing.xxs },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.screen,
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  badges: { flexDirection: 'row', gap: spacing.xs },
  who: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill },
  whoMe: { backgroundColor: colors.primaryLight },
  whoPartner: { backgroundColor: colors.sky },
  estimated: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primaryLight,
  },
});
