import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, radius, spacing } from '@/theme';

/** 설정 화면 묶음 제목 (Figma 143:5: 20 inkTertiary, 카드보다 4 안쪽) */
export function SectionHeader({ title, style }: { title: string; style?: StyleProp<ViewStyle> }) {
  return (
    <AppText
      variant="button"
      color="inkTertiary"
      accessibilityRole="header"
      style={[styles.sectionHeader, style]}>
      {title}
    </AppText>
  );
}

/** 목록 줄을 담는 흰 카드. 줄 사이에 구분선(양옆 16 들여씀)을 넣습니다 (Figma 143:6) */
export function ListGroup({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, style]}>
      {items.map((child, i) => (
        <Fragment key={i}>
          {i > 0 ? <View style={styles.divider} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

type ListRowProps = {
  title: string;
  /** 제목 아래 설명 (있으면 줄 높이 70) */
  description?: string;
  /** 오른쪽 값 글자. onPress가 있으면 "›"가 붙음 */
  value?: string;
  /** 오른쪽에 직접 넣을 요소 (Toggle 등) */
  right?: ReactNode;
  onPress?: () => void;
  /** 핑크 글자 (회원 탈퇴) */
  danger?: boolean;
};

/** 설정 목록 한 줄 (Figma: 기본 54, 설명 있으면 70) */
export function ListRow({ title, description, value, right, onPress, danger }: ListRowProps) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [
        styles.row,
        { minHeight: description ? 70 : 54 },
        pressed && styles.pressed,
      ]}>
      <View style={styles.texts}>
        <AppText color={danger ? 'primary' : 'ink'}>{title}</AppText>
        {description ? (
          <AppText variant="footnote" color="inkSecondary">
            {description}
          </AppText>
        ) : null}
      </View>
      {right ??
        (value !== undefined || onPress ? (
          <AppText color="inkTertiary">
            {value ?? ''}
            {onPress && !danger ? '  ›' : ''}
          </AppText>
        ) : null)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    marginLeft: spacing.screen + 4,
    marginBottom: 10,
  },
  group: {
    marginHorizontal: spacing.screen,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.button,
  },
  divider: {
    height: 1,
    marginHorizontal: 15,
    backgroundColor: colors.divider,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  texts: {
    flex: 1,
    gap: 4,
  },
  pressed: {
    backgroundColor: colors.paper,
  },
});
