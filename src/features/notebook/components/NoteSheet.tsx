import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { NOTE_MAX_LENGTH, noteLength } from '@/lib/notebook';
import { borderWidth, colors, fontFamily, radius, typography } from '@/theme';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 지금 저장된 내 한마디 */
  initial: string | null;
  saving?: boolean;
  /** 빈 글이면 한마디를 지운다 */
  onSave: (text: string) => void;
};

/** 내 한마디 쓰기 시트. 글자 수 제한을 입력 단계에서 막고, 남은 글자를 보여 준다 */
export function NoteSheet({ open, onClose, initial, saving, onSave }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="오늘의 한마디">
      {/* 열 때마다 저장된 글로 다시 시작하도록 열린 동안만 내용을 둔다 */}
      {open ? <NoteForm initial={initial} saving={saving} onSave={onSave} /> : null}
    </Sheet>
  );
}

function NoteForm({ initial, saving, onSave }: Pick<Props, 'initial' | 'saving' | 'onSave'>) {
  const [text, setText] = useState(initial ?? '');
  const length = noteLength(text);

  return (
    <View style={styles.form}>
      <View style={styles.box}>
        <TextInput
          value={text}
          onChangeText={setText}
          maxLength={NOTE_MAX_LENGTH}
          multiline
          autoFocus
          placeholder="오늘 데이트는 어땠나요?"
          placeholderTextColor={colors.inkFaint}
          accessibilityLabel="오늘의 한마디"
          style={styles.input}
        />
        <AppText variant="callout" color="inkSecondary" style={styles.counter}>
          {length}/{NOTE_MAX_LENGTH}
        </AppText>
      </View>
      <Button
        label={text.trim() ? '저장' : initial ? '한마디 지우기' : '저장'}
        size="sheet"
        loading={saving}
        disabled={!text.trim() && !initial}
        onPress={() => onSave(text)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  box: {
    minHeight: 140,
    padding: 14,
    backgroundColor: colors.butter,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.button,
  },
  input: {
    flex: 1,
    minHeight: 96,
    padding: 0,
    textAlignVertical: 'top',
    fontFamily: fontFamily.hand,
    fontSize: typography.input.fontSize,
    color: colors.ink,
  },
  counter: { alignSelf: 'flex-end' },
});
