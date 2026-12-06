import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Sheet } from '@/components/ui/Sheet';
import { useTabBarInset } from '@/components/ui/TabBar';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { DrawingCard } from '@/features/drawing/components/DrawingCard';
import { formatDrawingDateTime } from '@/features/drawing/format';
import { useDrawings } from '@/features/drawing/hooks/useDrawings';
import { saveDrawingToGallery } from '@/features/drawing/saveToGallery';
import { useMe } from '@/features/settings/hooks/useProfile';
import { josa } from '@/lib/text';
import { borderWidth, colors, radius, spacing } from '@/theme';
import type { Drawing, Who } from '@/types';

type Filter = 'all' | Who;

/** 카드 사이 간격 (Figma 172 + 18 + 172) */
const COLUMN_GAP = 18;
const ROW_GAP = 10;

/** 그림 기록 (Figma 138:551), 상세 시트 (141:2) */
export default function DrawingHistoryScreen() {
  const bottomInset = useTabBarInset();
  const { width: screenWidth } = useWindowDimensions();
  const cardWidth = Math.floor((screenWidth - spacing.screen * 2 - COLUMN_GAP) / 2);

  const partner = usePartnerName();
  const { data: me } = useMe();
  const myName = me?.name ?? '나';

  const [filter, setFilter] = useState<Filter>('all');
  const list = useDrawings(filter === 'all' ? undefined : filter);
  const drawings = list.data?.pages.flatMap((p) => p.items) ?? [];

  const [selected, setSelected] = useState<Drawing | null>(null);

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: '전체' },
    { value: 'partner', label: `${josa(partner, '이', '가')} 보낸` },
    { value: 'me', label: '내가 보낸' },
  ];

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScreenHeader title="그림 기록" back />

      <View style={styles.filters} accessibilityRole="tablist">
        {filters.map((f) => (
          <Chip
            key={f.value}
            height={34}
            textVariant="body"
            tone={filter === f.value ? 'pinkTexture' : 'plain'}
            onPress={() => setFilter(f.value)}>
            {f.label}
          </Chip>
        ))}
      </View>

      <FlatList
        data={drawings}
        keyExtractor={(d) => d.id}
        numColumns={2}
        columnWrapperStyle={styles.columns}
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset + spacing.lg }]}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        renderItem={({ item }) => (
          <DrawingCard
            drawing={item}
            width={cardWidth}
            authorName={item.author === 'me' ? myName : partner}
            authorLabel={item.author === 'me' ? '나' : partner}
            onPress={() => setSelected(item)}
          />
        )}
        ListEmptyComponent={
          list.isLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
          ) : (
            <View style={styles.empty}>
              <AppText color="inkSecondary" align="center">
                {filter === 'me'
                  ? '아직 보낸 그림이 없어요'
                  : filter === 'partner'
                    ? `아직 ${josa(partner, '이', '가')} 보낸 그림이 없어요`
                    : '아직 주고받은 그림이 없어요'}
              </AppText>
            </View>
          )
        }
        ListFooterComponent={
          list.isFetchingNextPage ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
          ) : undefined
        }
      />

      <DrawingDetailSheet drawing={selected} partner={partner} onClose={() => setSelected(null)} />
    </SafeAreaView>
  );
}

function DrawingDetailSheet({
  drawing,
  partner,
  onClose,
}: {
  drawing: Drawing | null;
  partner: string;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  // 닫히는 동안에도 내용이 보이도록 마지막 그림을 기억
  const [shown, setShown] = useState<Drawing | null>(drawing);
  if (drawing && drawing !== shown) setShown(drawing);

  const save = async () => {
    if (!shown) return;
    setSaving(true);
    try {
      const result = await saveDrawingToGallery(shown.image, shown.id);
      if (result === 'denied') {
        Alert.alert('사진 접근 권한이 필요해요', '설정에서 사진 추가를 허용해 주세요.');
      } else {
        Alert.alert('갤러리에 저장했어요');
      }
    } catch (e) {
      console.warn('[drawing] 갤러리 저장 실패', e);
      Alert.alert('저장하지 못했어요', '잠시 후 다시 해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  const title =
    shown?.author === 'me' ? '내가 보낸 그림' : `${josa(partner, '이', '가')} 보낸 그림`;

  return (
    <Sheet open={!!drawing} onClose={onClose} title={title}>
      {shown ? (
        <>
          <View style={styles.detailFrame}>
            <Image
              source={shown.image}
              style={styles.detailImage}
              contentFit="contain"
              accessibilityLabel={title}
            />
          </View>
          <AppText variant="label" color="inkTertiary">
            {formatDrawingDateTime(shown.createdAt)}
          </AppText>
          <Button label="갤러리에 저장 ↓" loading={saving} onPress={save} />
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  filters: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xs,
    paddingBottom: 18,
  },
  list: {
    paddingHorizontal: spacing.screen,
    gap: ROW_GAP,
  },
  columns: {
    gap: COLUMN_GAP,
  },
  loading: {
    marginTop: spacing.xxl,
  },
  empty: {
    paddingTop: 80,
  },
  detailFrame: {
    alignSelf: 'center',
    width: '90%',
    aspectRatio: 1,
    maxWidth: 320,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.note,
    overflow: 'hidden',
    padding: 9,
  },
  detailImage: {
    flex: 1,
  },
});
