import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/components/mascot/Mascot';
import { AppText } from '@/components/ui/AppText';
import { SketchBorder } from '@/components/ui/SketchBorder';
import { borderWidth, colors, notebook, radius } from '@/theme';
import type { Notebook } from '@/types';

type Props = {
  notebook: Pick<Notebook, 'coverTitle' | 'dateCount' | 'photoCount' | 'month'>;
  width: number;
};

/**
 * 월 표지. 천 표지 위에 마스킹 테이프로 붙인 종이 라벨에 "12월 우리들의 만남"을 손글씨로 쓰고,
 * 그 달의 데이트 수와 사진 수, 마스코트 스티커를 붙인다.
 */
export function NotebookCover({ notebook: nb, width }: Props) {
  const height = width * notebook.pageAspect;
  const label = nb.coverTitle.split(' ');
  // "12월 우리들의 만남" → "12월" / "우리들의 만남"
  const monthPart = label[0];
  const titlePart = label.slice(1).join(' ');

  return (
    <View style={[styles.cover, { width, height }]}>
      <View style={styles.spine} />
      <View style={[styles.paper, { top: height * 0.14, left: width * 0.14, right: width * 0.08 }]}>
        <View style={styles.tape} />
        <AppText variant="hero" color="primary" align="center">
          {monthPart}
        </AppText>
        <AppText variant="display" align="center">
          {titlePart}
        </AppText>
        <View style={styles.rule} />
        <AppText variant="cardTitle" color="inkSecondary" align="center">
          {nb.dateCount > 0
            ? `데이트 ${nb.dateCount}번 · 사진 ${nb.photoCount}장`
            : '아직 남긴 데이트가 없어요'}
        </AppText>
        <SketchBorder radius={radius.note} seed={11} />
      </View>
      <View style={[styles.sticker, { right: width * 0.1, bottom: height * 0.07 }]}>
        <Mascot pose={nb.dateCount > 0 ? 'celebrate' : 'sleep'} size={width * 0.36} />
      </View>
      <AppText
        variant="subtitle"
        color="primary"
        style={[styles.heart, { left: width * 0.2, bottom: height * 0.14 }]}>
        ♥
      </AppText>
      <SketchBorder radius={radius.note} seed={5} />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    overflow: 'hidden',
    backgroundColor: colors.notebookCover,
    borderRadius: radius.note,
  },
  spine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '7%',
    backgroundColor: colors.notebookSpine,
    borderRightWidth: borderWidth.hairline,
    borderRightColor: colors.line,
  },
  paper: {
    position: 'absolute',
    backgroundColor: colors.notebookPaper,
    borderRadius: radius.note,
    paddingTop: 26,
    paddingBottom: 22,
    paddingHorizontal: 12,
    gap: 4,
  },
  tape: {
    position: 'absolute',
    top: -9,
    alignSelf: 'center',
    width: 86,
    height: 18,
    backgroundColor: colors.tapeYellow,
    transform: [{ rotate: '-3deg' }],
  },
  rule: {
    height: borderWidth.hairline,
    marginVertical: 6,
    backgroundColor: colors.notebookRule,
  },
  sticker: { position: 'absolute', transform: [{ rotate: '6deg' }] },
  heart: { position: 'absolute', transform: [{ rotate: '-12deg' }] },
});
