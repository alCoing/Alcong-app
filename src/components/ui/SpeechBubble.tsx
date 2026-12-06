import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import BubbleTail from '@/assets/icons/bubble-tail.svg';
import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, radius } from '@/theme';

type Props = {
  text: string;
  style?: StyleProp<ViewStyle>;
};

/** 펫 말풍선 (Figma: Speech Bubble 130:123 + 꼬리 130:125). 꼬리는 아래 가운데 */
export function SpeechBubble({ text, style }: Props) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.bubble}>
        <AppText align="center" numberOfLines={2}>
          {text}
        </AppText>
      </View>
      <BubbleTail width={14} height={10} style={styles.tail} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    alignItems: 'center',
  },
  bubble: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.pill,
  },
  tail: {
    marginTop: -1,
    transform: [{ rotate: '180deg' }],
  },
});
