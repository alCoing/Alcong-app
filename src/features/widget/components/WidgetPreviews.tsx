import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { josa } from '@/lib/text';
import { borderWidth, colors, radius, spacing } from '@/theme';

import type { WidgetProps } from '../data';

/** 미리보기는 앱 그림을 그대로 씀 (실제 위젯은 공유 폴더의 PNG 파일) */
export type PreviewImages = {
  pet: ImageSource | null;
  drawing: string | null;
  topic: string | null;
};

type TileProps = {
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  pink?: boolean;
  children: ReactNode;
};

/** 위젯 한 칸 + 아래 이름 */
function Tile({ label, onPress, style, pink, children }: TileProps) {
  return (
    <View style={[styles.tileWrap, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} 위젯 미리보기, 눌러서 해당 화면으로`}
        onPress={onPress}
        style={({ pressed }) => [styles.tile, pink && styles.tilePink, pressed && styles.pressed]}>
        {pink ? <PencilTexture /> : null}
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

/** 홈 화면 위젯: 소형, 빈 상태, 중형 (Figma 142:131) */
export function HomeWidgetPreviews({
  props,
  images,
  onPress,
}: {
  props: WidgetProps;
  images: PreviewImages;
  onPress: (path: '/' | '/drawing/history') => void;
}) {
  const days = props.days === null ? '♥' : props.daysText;
  return (
    <Tray>
      <View style={styles.row}>
        <Tile label="소형" style={styles.flex} onPress={() => onPress('/drawing/history')}>
          {images.drawing ? (
            <Image source={images.drawing} style={styles.drawing} contentFit="contain" />
          ) : (
            <AppText color="inkSecondary">받은 그림 없음</AppText>
          )}
          <AppText style={styles.cornerDays}>{`♥ ${days}`}</AppText>
        </Tile>
        <Tile
          label="빈 상태 (받은 그림 없음)"
          style={styles.flex}
          pink
          onPress={() => onPress('/')}>
          {images.pet ? (
            <Image source={images.pet} style={styles.pet} contentFit="contain" />
          ) : null}
          <AppText variant="subtitle">{days}</AppText>
        </Tile>
      </View>
      <Tile label="중형" onPress={() => onPress('/drawing/history')}>
        <View style={styles.medium}>
          {images.drawing ? (
            <Image source={images.drawing} style={styles.mediumDrawing} contentFit="contain" />
          ) : (
            <View style={styles.mediumDrawing} />
          )}
          <View style={styles.flex}>
            <AppText variant="footnote" color="inkSecondary">
              {props.drawingCaption}
            </AppText>
            <AppText variant="display">{days}</AppText>
            <AppText color="inkTertiary" style={styles.mediumPet}>
              {props.petName}
            </AppText>
          </View>
          {images.pet ? (
            <Image source={images.pet} style={styles.mediumPetImage} contentFit="contain" />
          ) : null}
        </View>
      </Tile>
    </Tray>
  );
}

/** 오늘의 주제 위젯: 아침 / 한 명만 그림 / 둘 다 완료 (Figma 142:217). 지금 상태를 강조 */
export function TopicWidgetPreviews({
  props,
  images,
  onPress,
}: {
  props: WidgetProps;
  images: PreviewImages;
  onPress: () => void;
}) {
  const current = props.topicState;
  return (
    <Tray>
      <View style={styles.row}>
        <Tile label="아침" pink style={styles.flex} onPress={onPress}>
          <View style={styles.topicMorning}>
            <AppText variant="footnote" color="inkSecondary">
              오늘의 주제
            </AppText>
            <AppText variant="input" numberOfLines={3}>
              {props.topicTitle || '오늘의 주제'}
            </AppText>
          </View>
        </Tile>
        <Tile label="한 명만 그림" style={styles.flex} onPress={onPress}>
          {current === 'one' && images.topic ? (
            <Image source={images.topic} style={styles.topicImage} contentFit="contain" />
          ) : images.pet ? (
            <Image source={images.pet} style={styles.topicImage} contentFit="contain" />
          ) : null}
          <AppText variant="footnote" numberOfLines={1}>
            {current === 'one'
              ? props.topicCaption
              : `${josa(props.partnerName, '이', '가')} 그렸어요`}
          </AppText>
        </Tile>
        <Tile label="둘 다 완료" style={styles.flex} onPress={onPress}>
          {current === 'both' && images.topic ? (
            <Image source={images.topic} style={styles.topicImage} contentFit="contain" />
          ) : (
            <AppText variant="footnote" color="inkSecondary">
              상대 그림
            </AppText>
          )}
        </Tile>
      </View>
      <AppText variant="footnote" color="inkSecondary" align="center">
        {current === 'morning'
          ? '지금은 "아침" 상태예요'
          : current === 'one'
            ? '지금은 "한 명만 그림" 상태예요'
            : current === 'both'
              ? '지금은 "둘 다 완료" 상태예요'
              : '오늘의 주제를 불러오는 중이에요'}
      </AppText>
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
          <AppText variant="callout" color="white" numberOfLines={1}>
            {props.petStatus}
          </AppText>
          <View style={styles.lockBar}>
            <View style={[styles.lockBarFill, { width: `${props.hungerRatio * 100}%` }]} />
          </View>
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
    backgroundColor: colors.surface,
  },
  tilePink: {
    backgroundColor: colors.primarySoft,
  },
  pressed: {
    opacity: 0.8,
  },
  drawing: {
    width: '100%',
    height: 96,
  },
  cornerDays: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  pet: {
    width: 70,
    height: 80,
  },
  medium: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  mediumDrawing: {
    width: 120,
    height: 110,
  },
  mediumPet: {
    marginTop: spacing.sm,
  },
  mediumPetImage: {
    position: 'absolute',
    right: 0,
    bottom: -4,
    width: 50,
    height: 58,
  },
  topicMorning: {
    alignSelf: 'stretch',
    gap: 4,
  },
  topicImage: {
    width: '100%',
    height: 70,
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
  lockBar: {
    height: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.white,
    overflow: 'hidden',
  },
  lockBarFill: {
    height: '100%',
    backgroundColor: colors.white,
  },
});
