import { forwardRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { AppText, FONT_SCALE_MAX } from '@/components/ui/AppText';
import { borderWidth, colors, fontFamily, radius, typography } from '@/theme';

type Props = Omit<TextInputProps, 'style'> & {
  label?: string;
  /** 입력창 아래 안내 문구 */
  helper?: string;
  /** 오류 문구 (helper 대신 핑크로 표시) */
  error?: string | null;
  /** maxLength가 있으면 오른쪽 아래에 글자 수 표시 (예: 0/10) */
  showCounter?: boolean;
  /** 입력 대신 눌러서 여는 필드 (날짜 선택 등). 지정하면 키보드가 뜨지 않음 */
  onPressField?: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * 라벨 + 입력창 + 안내 문구 + 글자 수 (Figma 136:173~182: 362×54, r14, 글자 18).
 * Figma에 포커스·오류 상태가 없어서, 포커스는 핑크 외곽선으로 임시 처리합니다.
 */
export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  {
    label,
    helper,
    error,
    showCounter = true,
    onPressField,
    maxLength,
    value = '',
    style,
    onFocus,
    onBlur,
    ...inputProps
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const counter = showCounter && maxLength ? `${[...value].length}/${maxLength}` : null;

  return (
    <View style={[styles.wrap, style]}>
      {label ? <AppText variant="input">{label}</AppText> : null}

      <Pressable
        disabled={!onPressField}
        onPress={onPressField}
        accessibilityRole={onPressField ? 'button' : undefined}
        accessibilityLabel={
          onPressField
            ? [label, value || inputProps.placeholder].filter(Boolean).join(', ')
            : undefined
        }
        style={[styles.box, (focused || error) && styles.boxActive]}>
        <TextInput
          ref={ref}
          // 위에 보이는 라벨과 안내 문구를 화면 읽기에 연결
          accessibilityLabel={label}
          accessibilityHint={error ?? helper}
          maxFontSizeMultiplier={FONT_SCALE_MAX.normal}
          {...inputProps}
          value={value}
          maxLength={maxLength}
          editable={!onPressField && inputProps.editable !== false}
          pointerEvents={onPressField ? 'none' : 'auto'}
          placeholderTextColor={colors.inkFaint}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={styles.input}
        />
      </Pressable>

      {helper || error || counter ? (
        <View style={styles.footer}>
          <AppText
            variant="callout"
            color={error ? 'primary' : 'inkSecondary'}
            style={styles.helper}>
            {error ?? helper ?? ''}
          </AppText>
          {counter ? (
            <AppText variant="callout" color="inkSecondary">
              {counter}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
  },
  box: {
    height: 54,
    justifyContent: 'center',
    paddingHorizontal: 17,
    backgroundColor: colors.surface,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: radius.button,
  },
  boxActive: {
    borderColor: colors.primary,
  },
  input: {
    fontFamily: fontFamily.hand,
    fontSize: typography.input.fontSize,
    color: colors.ink,
    padding: 0,
  },
  footer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  helper: {
    flex: 1,
  },
});
