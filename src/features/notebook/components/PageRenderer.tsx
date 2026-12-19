import { Image } from 'expo-image';
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { SketchBorder } from '@/components/ui/SketchBorder';
import { borderWidth, colors, notebook, radius, type ColorToken } from '@/theme';
import type { NotebookPage, Who } from '@/types';

import { PlacementLayer } from './PlacementView';
import { PAGE_REGIONS, photoSlots, regionToPixels } from '../pageLayout';

type Props = {
  page: NotebookPage;
  /** 페이지 폭. 높이는 `notebook.pageAspect`로 정해진다 */
  width: number;
  /** 상대 한마디 포스트잇에 적을 이름 */
  partnerName: string;
  /** 내 한마디를 누름 (없으면 누를 수 없음) */
  onPressMyNote?: () => void;
  /** 꾸미기 화면이 꾸밈 층을 직접 그릴 때 넘긴다. 없으면 저장된 꾸밈(스티커·손그림)을 읽기 전용으로 그린다 */
  overlay?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

const TAPE_COLORS: ColorToken[] = ['tapeYellow', 'tapePink', 'tapeSky'];
const HOLES = 9;

/** 장소 이름을 "→"로 잇는다. 길면 앞의 몇 곳과 "외 N곳" */
export function placesLine(places: readonly string[], max = 4): string {
  if (places.length <= max) return places.join(' → ');
  return `${places.slice(0, max).join(' → ')} 외 ${places.length - max}곳`;
}

/**
 * 수첩 한 페이지. 읽기 화면(수첩 탭)과 꾸미기 화면이 같은 렌더러를 쓴다.
 * 위에서부터 날짜 제목, 폴라로이드 사진(기울기·테이프), 오늘 간 곳, 각자 한마디 포스트잇.
 */
export const PageRenderer = memo(function PageRenderer({
  page,
  width,
  partnerName,
  onPressMyNote,
  overlay,
  style,
}: Props) {
  const height = width * notebook.pageAspect;
  const title = regionToPixels(PAGE_REGIONS.title, width);
  const photos = regionToPixels(PAGE_REGIONS.photos, width);
  const places = regionToPixels(PAGE_REGIONS.places, width);
  const notes = regionToPixels(PAGE_REGIONS.notes, width);
  const slots = photoSlots(page.photos.length);
  const line = placesLine(page.places);
  const noteWidth = (notes.w - 12) / 2;

  return (
    <View style={[styles.page, { width, height }, style]}>
      {/* 바인딩 구멍 */}
      {Array.from({ length: HOLES }, (_, i) => (
        <View
          key={i}
          style={[
            styles.hole,
            { left: width * 0.035, top: height * (0.07 + (i * 0.86) / (HOLES - 1)) },
          ]}
        />
      ))}

      <View
        style={{
          position: 'absolute',
          left: title.x,
          top: title.y,
          width: title.w,
          height: title.h,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
        }}>
        <AppText variant="headline" numberOfLines={1} style={styles.flex}>
          {page.title}
        </AppText>
        {page.draft ? (
          <View style={styles.draft} accessibilityLabel="초안">
            <AppText variant="footnote" color="primary">
              초안
            </AppText>
          </View>
        ) : null}
      </View>

      <View
        style={{
          position: 'absolute',
          left: photos.x,
          top: photos.y,
          width: photos.w,
          height: photos.h,
        }}>
        {page.photos.length === 0 ? (
          <View style={styles.noPhoto}>
            <AppText variant="callout" color="inkFaint" align="center">
              고른 사진이 없어요
            </AppText>
          </View>
        ) : null}
        {slots.map((slot, i) => {
          const photo = page.photos[i];
          const w = slot.w * photos.w;
          const h = slot.h * photos.h;
          return (
            <View
              key={photo.id}
              style={[
                styles.frame,
                {
                  width: w,
                  height: h,
                  left: slot.cx * photos.w - w / 2,
                  top: slot.cy * photos.h - h / 2,
                  padding: Math.max(4, w * 0.06),
                  // 아래 여백을 더 두꺼운 폴라로이드 모양으로
                  paddingBottom: w * 0.2,
                  transform: [{ rotate: `${slot.rotation}deg` }],
                },
              ]}>
              <Image
                source={photo.uri}
                contentFit="cover"
                style={styles.photo}
                accessibilityLabel={`${i + 1}번째 사진`}
              />
              <View
                style={[
                  styles.tape,
                  { width: w * 0.42, backgroundColor: colors[TAPE_COLORS[slot.tape]] },
                ]}
              />
            </View>
          );
        })}
      </View>

      <View
        style={{
          position: 'absolute',
          left: places.x,
          top: places.y,
          width: places.w,
          height: places.h,
        }}>
        <AppText variant="callout" color="primary">
          오늘 간 곳
        </AppText>
        <AppText variant="cardTitle" numberOfLines={3} color={line ? 'ink' : 'inkFaint'}>
          {line || '머문 곳이 아직 없어요'}
        </AppText>
      </View>

      <View
        style={{
          position: 'absolute',
          left: notes.x,
          top: notes.y,
          width: notes.w,
          height: notes.h,
          flexDirection: 'row',
          gap: 12,
        }}>
        <NoteCard
          who="me"
          label="나"
          text={page.notes.me}
          width={noteWidth}
          tilt={-1.5}
          background="butter"
          onPress={onPressMyNote}
          placeholder={onPressMyNote ? '눌러서 한마디 남기기' : '아직 한마디가 없어요'}
        />
        <NoteCard
          who="partner"
          label={partnerName}
          text={page.notes.partner}
          width={noteWidth}
          tilt={1.5}
          background="mint"
          placeholder="아직 한마디가 없어요"
        />
      </View>

      {overlay ?? (
        <PlacementLayer
          placements={page.placements}
          attachments={page.attachments}
          width={width}
          height={height}
        />
      )}

      <SketchBorder radius={radius.note} seed={page.id.length + 3} />
    </View>
  );
});

function NoteCard({
  who,
  label,
  text,
  width,
  tilt,
  background,
  placeholder,
  onPress,
}: {
  who: Who;
  label: string;
  text: string | null;
  width: number;
  tilt: number;
  background: ColorToken;
  placeholder: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${label}의 한마디, ${text ?? placeholder}`}
      style={[
        styles.note,
        { width, backgroundColor: colors[background], transform: [{ rotate: `${tilt}deg` }] },
      ]}>
      <AppText
        variant="footnote"
        color={who === 'me' ? 'inkSecondary' : 'success'}
        numberOfLines={1}>
        {label}
      </AppText>
      <AppText
        variant="callout"
        numberOfLines={5}
        color={text ? 'ink' : 'inkFaint'}
        style={styles.noteText}>
        {text ?? placeholder}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: {
    overflow: 'hidden',
    backgroundColor: colors.notebookPaper,
    borderRadius: radius.note,
  },
  flex: { flex: 1 },
  hole: {
    position: 'absolute',
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.paper,
    borderWidth: borderWidth.hairline,
    borderColor: colors.notebookRule,
  },
  draft: {
    borderRadius: radius.full,
    borderWidth: borderWidth.hairline,
    borderColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 1,
    backgroundColor: colors.primarySoft,
  },
  noPhoto: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: borderWidth.dashed,
    borderStyle: 'dashed',
    borderColor: colors.lineDashed,
    borderRadius: radius.note,
  },
  frame: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.polaroid,
  },
  photo: {
    flex: 1,
    backgroundColor: colors.photo,
  },
  tape: {
    position: 'absolute',
    top: -7,
    alignSelf: 'center',
    height: 14,
    transform: [{ rotate: '-2deg' }],
  },
  note: {
    height: '100%',
    padding: 10,
    gap: 2,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.note,
  },
  noteText: { flex: 1 },
});
