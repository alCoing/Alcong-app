import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors, radius, spacing } from '@/theme';

import type { WidgetProps } from '../data';

type TileProps = {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** 위젯 한 칸 + 아래 이름 */
function Tile({ label, onPress, style, children }: TileProps) {
  return (
    <View style={[styles.tileWrap, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} 위젯 미리보기, 눌러서 홈으로`}
        onPress={onPress}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
        <PencilTexture />
        {children}
      </Pressable>
      <AppText variant="footnote" color="inkSecondary" align="center">
        {label}
      </AppText>
    </View>
  );
}

export function Tray({ children }: { children: ReactNode }) {
  return <View style={styles.tray}>{children}</View>;
}

/** 홈 화면 위젯: 소형은 D+N(데이트 중이면 한 줄 추가), 중형은 D+N + 최근 데이트 */
export function HomeWidgetPreviews({
  props,
  onPress,
}: {
  props: WidgetProps;
  onPress: () => void;
}) {
  return (
    <Tray>
      <View style={styles.row}>
        <Tile label="소형" style={styles.flex} onPress={onPress}>
          <AppText variant="footnote" color="primary">
            ♥
          </AppText>
          <AppText variant="footnote" color="inkSecondary">
            우리가 만난 지
          </AppText>
          <AppText variant="display">{props.daysText}</AppText>
          {props.activeLine ? (
            <AppText variant="footnote" color="primary" numberOfLines={1}>
              {props.activeLine}
            </AppText>
          ) : null}
        </Tile>
        <Tile label="중형" style={styles.flexWide} onPress={onPress}>
          <View style={styles.mediumRow}>
            <View style={styles.mediumLeft}>
              <AppText variant="footnote" color="inkSecondary">
                우리가 만난 지
              </AppText>
              <AppText variant="display">{props.daysText}</AppText>
            </View>
            <View style={styles.mediumRight}>
              <AppText variant="footnote" color="primary" numberOfLines={1}>
                {props.activeLine || '최근 데이트'}
              </AppText>
              <AppText variant="subtitle" numberOfLines={1}>
                {props.recentDay || '아직 기록이 없어요'}
              </AppText>
              {props.recentMeta ? <AppText variant="callout">{props.recentMeta}</AppText> : null}
              {props.recentPlaces ? (
                <AppText variant="footnote" color="inkSecondary" numberOfLines={2}>
                  {props.recentPlaces}
                </AppText>
              ) : null}
            </View>
          </View>
        </Tile>
      </View>
    </Tray>
  );
}

/** 잠금화면 위젯 (iOS 16+): 원형, 사각형, 한 줄 */
export function LockWidgetPreview({ props }: { props: WidgetProps }) {
  const today = new Date();
  const date = `${today.getMonth() + 1}월 ${today.getDate()}일 ${'일월화수목금토'[today.getDay()]}요일`;
  const time = `${today.getHours() % 12 || 12}:${String(today.getMinutes()).padStart(2, '0')}`;
  return (
    <View style={styles.lock} accessibilityLabel="잠금화면 위젯 미리보기">
      <AppText variant="callout" color="white" align="center">
        {date}
      </AppText>
      <AppText style={styles.lockTime} color="white" align="center">
        {time}
      </AppText>
      <View style={styles.lockRow}>
        <View style={styles.lockCircle}>
          <AppText variant="input" color="white">
            {props.days === null ? '♥' : String(props.days)}
          </AppText>
          <AppText variant="footnote" color="white">
            {props.days === null ? '알콩' : `D+${props.days}`}
          </AppText>
        </View>
        <View style={styles.lockRect}>
          <AppText variant="footnote" color="white" numberOfLines={1}>
            우리가 만난 지
          </AppText>
          <AppText variant="input" color="white" numberOfLines={1}>
            {props.daysText}
          </AppText>
          {props.activeLine ? (
            <AppText variant="footnote" color="white" numberOfLines={1}>
              {props.activeLine}
            </AppText>
          ) : null}
        </View>
      </View>
      <AppText variant="callout" color="white" align="center" numberOfLines={1}>
        {props.lockLine}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  flexWide: {
    flex: 2,
  },
  mediumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  mediumLeft: {
    alignItems: 'center',
  },
  mediumRight: {
    flex: 1,
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tray: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.buttonLarge,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.widgetTray,
  },
  tileWrap: {
    gap: 6,
  },
  tile: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: spacing.sm,
    borderRadius: 20,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.primarySoft,
  },
  pressed: {
    opacity: 0.8,
  },
  lock: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: 24,
    backgroundColor: colors.lockScreen,
  },
  lockTime: {
    fontSize: 64,
    lineHeight: 76,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.xs,
  },
  lockCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lockTile,
  },
  lockRect: {
    flex: 1,
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.lockTile,
  },
});
