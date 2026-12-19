import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { colors, radius } from '@/theme';

type Props = {
  uri: string;
  size: number;
  selected: boolean;
  onToggle: () => void;
  /** 접근성 설명 (예: "12월 6일 오전 10:23 사진") */
  label: string;
};

/** 격자 썸네일 한 칸. 오른쪽 위 동그라미로 선택 여부를 보여 준다 */
export const PhotoGridCell = memo(function PhotoGridCell({
  uri,
  size,
  selected,
  onToggle,
  label,
}: Props) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={{ width: size, height: size }}>
      <Image
        source={{ uri }}
        style={[styles.image, !selected && styles.dimmed]}
        contentFit="cover"
        recyclingKey={uri}
        transition={80}
      />
      <View style={[styles.mark, selected && styles.markOn]}>
        {selected ? (
          <AppText variant="footnote" color="white" style={styles.check}>
            ✓
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  image: { flex: 1, borderRadius: radius.note, backgroundColor: colors.photo },
  dimmed: { opacity: 0.45 },
  mark: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.white,
    backgroundColor: 'rgba(35, 37, 43, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  markOn: { backgroundColor: colors.primary, borderColor: colors.white },
  check: { lineHeight: 16 },
});
