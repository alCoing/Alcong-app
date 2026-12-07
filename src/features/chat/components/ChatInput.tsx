import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AppText, FONT_SCALE_MAX } from '@/components/ui/AppText';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { borderWidth, colors, fontFamily, spacing, typography } from '@/theme';

type Props = {
  /** 첨부 패널이 열려 있으면 + 대신 × */
  attachOpen: boolean;
  onToggleAttach: () => void;
  onFocus: () => void;
  onSend: (text: string) => void;
};

const MAX_LENGTH = 1000;

/** 입력 막대 (Figma Input Bar 131:224: 370×58, r16, +36, 보내기 60×36) */
export function ChatInput({ attachOpen, onToggleAttach, onFocus, onSend }: Props) {
  const [text, setText] = useState('');
  const canSend = text.trim().length > 0;

  const send = () => {
    if (!canSend) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={attachOpen ? '첨부 닫기' : '사진, 그림, 스티커 보내기'}
        accessibilityState={{ expanded: attachOpen }}
        onPress={onToggleAttach}
        hitSlop={6}
        style={[styles.round, attachOpen ? styles.roundOpen : styles.roundClosed]}>
        <PencilTexture />
        <AppText variant="sheetTitle" color={attachOpen ? 'white' : 'ink'} style={styles.plus}>
          {attachOpen ? '×' : '+'}
        </AppText>
      </Pressable>
      <TextInput
        value={text}
        onChangeText={setText}
        onFocus={onFocus}
        placeholder="메시지 보내기…"
        maxFontSizeMultiplier={FONT_SCALE_MAX.normal}
        placeholderTextColor={colors.inkFaint}
        multiline
        maxLength={MAX_LENGTH}
        accessibilityLabel="메시지 입력"
        style={styles.input}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="보내기"
        accessibilityState={{ disabled: !canSend }}
        disabled={!canSend}
        onPress={send}
        style={[styles.send, !canSend && styles.sendDisabled]}>
        <PencilTexture />
        <AppText variant="label" color="white">
          보내기
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: 58,
    paddingHorizontal: 9,
    paddingVertical: 10,
    gap: 10,
    backgroundColor: colors.surfaceWarm,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: 16,
  },
  round: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
  },
  roundClosed: {
    backgroundColor: colors.primarySoft,
  },
  roundOpen: {
    backgroundColor: colors.primary,
  },
  plus: {
    lineHeight: 32,
  },
  input: {
    flex: 1,
    minHeight: 36,
    maxHeight: 120,
    paddingTop: 7,
    paddingBottom: 7,
    paddingHorizontal: 0,
    fontFamily: fontFamily.hand,
    fontSize: typography.body.fontSize,
    color: colors.ink,
  },
  send: {
    width: 60,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.primary,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    marginLeft: spacing.xxs,
  },
  sendDisabled: {
    opacity: 0.5,
  },
});
