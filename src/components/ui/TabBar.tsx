import { Image } from 'expo-image';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { FC } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SvgProps } from 'react-native-svg';

import ChatIcon from '@/assets/icons/tab-chat.svg';
import HomeIcon from '@/assets/icons/tab-home.svg';
import NotebookIcon from '@/assets/icons/tab-notebook.svg';
import RecordsIcon from '@/assets/icons/tab-records.svg';
import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, radius, tabBar } from '@/theme';

const activeBlob = require('@/assets/images/textures/tab-active-blob.png');

/** 탭 라우트 이름 → 라벨, 아이콘 (Figma TabBar 130:162) */
const TABS: Record<string, { label: string; Icon: FC<SvgProps> }> = {
  index: { label: '홈', Icon: HomeIcon },
  records: { label: '기록', Icon: RecordsIcon },
  notebook: { label: '수첩', Icon: NotebookIcon },
  chat: { label: '채팅', Icon: ChatIcon },
};

/** 탭바가 화면 아래를 덮는 높이. 탭 화면의 스크롤 영역 아래 여백에 씁니다. */
export function useTabBarInset() {
  const insets = useSafeAreaInsets();
  return tabBar.height + bottomOffset(insets.bottom) + 12;
}

function bottomOffset(safeBottom: number) {
  // Figma(홈 인디케이터 34pt 기기)에서 탭바는 화면 아래에서 18pt 위에 떠 있음
  return Math.max(safeBottom - 16, 12);
}

/**
 * 떠 있는 카드형 탭바.
 * TODO(1단계): 아이콘 활성/비활성 변형을 Figma에 맞게 다듬기 (현재 Figma에는 홈 활성 상태만 있음)
 */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { bottom: bottomOffset(insets.bottom) }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const tint = focused ? colors.ink : colors.inkMuted;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            onPress={onPress}
            style={styles.item}>
            <View style={styles.iconWrap}>
              {focused && <Image source={activeBlob} style={styles.blob} />}
              <tab.Icon width={24} height={24} color={tint} />
            </View>
            <AppText variant="footnote" color={focused ? 'ink' : 'inkMuted'} numberOfLines={1}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: tabBar.sideInset,
    right: tabBar.sideInset,
    height: tabBar.height,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderWidth: borderWidth.hairline,
    borderRadius: radius.tabBar,
    paddingHorizontal: 13,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 5,
  },
  iconWrap: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blob: {
    position: 'absolute',
    width: 38,
    height: 38,
  },
});
