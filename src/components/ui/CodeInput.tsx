import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { borderWidth, colors, fontFamily, radius } from '@/theme';

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** 칸 수 (기본 6) */
  length?: number;
  /** 입력값 정리 (대문자 변환, 허용 문자만 남기기 등). 길이 자르기는 컴포넌트가 함 */
  normalize?: (raw: string) => string;
  /** 오류 문구. 있으면 채워진 칸이 핑크 외곽선 */
  error?: string | null;
  /** 모든 칸이 채워지면 호출 */
  onComplete?: (value: string) => void;
  autoFocus?: boolean;
  editable?: boolean;
};

/**
 * 6자리 코드 입력 (Figma 136:60~65, 오류 136:101~113).
 * 보이지 않는 TextInput 하나가 입력을 받고, 칸은 글자만 보여 줍니다 (붙여넣기 지원).
 */
export function CodeInput({
  value,
  onChange,
  length = 6,
  normalize = (raw) => raw.toUpperCase(),
  error,
  onComplete,
  autoFocus,
  editable = true,
}: Props) {
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const chars = value.split('');
  const activeIndex = Math.min(value.length, length - 1);

  const handleChange = (raw: string) => {
    const next = normalize(raw).slice(0, length);
    onChange(next);
    if (next.length === length && next !== value) onComplete?.(next);
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        style={styles.row}
        onPress={() => inputRef.current?.focus()}
        accessibilityRole="none"
        accessibilityLabel={`${length}자리 코드 입력, ${value.length}자 입력됨`}>
        {Array.from({ length }, (_, i) => {
          const char = chars[i];
          const isActive = focused && editable && i === activeIndex && value.length < length;
          return (
            <View
              key={i}
              style={[
                styles.box,
                char && error ? styles.boxError : null,
                isActive && styles.boxFocus,
              ]}>
              <AppText variant="display">{char ?? ''}</AppText>
            </View>
          );
        })}
      </Pressable>

      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChange}
        maxLength={length}
        autoFocus={autoFocus}
        editable={editable}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        keyboardType="default"
        caretHidden
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.hiddenInput}
      />

      {error ? (
        <AppText
          variant="label"
          color="primary"
          style={styles.error}
          accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  box: {
    width: 52,
    // 좁은 화면에서는 칸이 같이 줄어듦 (Figma 52)
    flexShrink: 1,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.input,
  },
  boxError: {
    borderWidth: borderWidth.dashed,
    borderColor: colors.primary,
  },
  boxFocus: {
    borderWidth: borderWidth.focus,
    borderColor: colors.primary,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
    fontFamily: fontFamily.hand,
  },
  error: {
    marginTop: 12,
  },
});
