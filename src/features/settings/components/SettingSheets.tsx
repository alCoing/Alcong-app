import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { TextField } from '@/components/ui/TextField';
import { WheelColumn, WheelHighlight } from '@/components/ui/WheelPicker';
import { spacing } from '@/theme';

import { fromTimeParts, toTimeParts } from '../time';

/** 글자 하나 고치기 (이름, 상대 애칭 — Figma 143:373: 입력창 + 안내 + 2/10 + 저장) */
export function TextEditSheet({
  open,
  onClose,
  title,
  value,
  placeholder,
  helper,
  maxLength = 10,
  allowEmpty = false,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  value: string;
  placeholder?: string;
  helper?: string;
  maxLength?: number;
  /** 비워서 저장할 수 있는지 (애칭은 비우면 상대 이름으로) */
  allowEmpty?: boolean;
  onSave: (value: string) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <TextEditBody
        value={value}
        placeholder={placeholder}
        helper={helper}
        maxLength={maxLength}
        allowEmpty={allowEmpty}
        onSave={(v) => {
          onSave(v);
          onClose();
        }}
      />
    </Sheet>
  );
}

function TextEditBody({
  value,
  placeholder,
  helper,
  maxLength,
  allowEmpty,
  onSave,
}: {
  value: string;
  placeholder?: string;
  helper?: string;
  maxLength: number;
  allowEmpty: boolean;
  onSave: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  const trimmed = text.trim();
  const canSave = (allowEmpty || trimmed.length > 0) && trimmed !== value.trim();

  return (
    <>
      <TextField
        autoFocus
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        helper={helper}
        maxLength={maxLength}
        returnKeyType="done"
        onSubmitEditing={() => canSave && onSave(trimmed)}
        style={styles.field}
      />
      <Button label="저장" size="sheet" disabled={!canSave} onPress={() => onSave(trimmed)} />
    </>
  );
}

const MERIDIEMS = ['오전', '오후'];
const HOURS = Array.from({ length: 12 }, (_, i) => String(i === 0 ? 12 : i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

/** 알림 시간 고르기 (Figma 없음 → 사귄 날짜 휠과 같은 모양). 5분 단위. 지금 쓰는 화면은 없고 알림 시간 설정이 생길 때 씁니다 */
export function TimePickerSheet({
  open,
  onClose,
  title,
  value,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** `HH:MM` */
  value: string;
  onSave: (value: string) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <TimePickerBody
        value={value}
        onSave={(v) => {
          onSave(v);
          onClose();
        }}
      />
    </Sheet>
  );
}

function TimePickerBody({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const initial = toTimeParts(value);
  const [pm, setPm] = useState(initial.pm);
  const [hour12, setHour12] = useState(initial.hour12);
  const [minute, setMinute] = useState(initial.minute - (initial.minute % 5));

  return (
    <>
      <View style={styles.wheel}>
        <WheelHighlight />
        <View style={styles.columns}>
          <WheelColumn
            width={90}
            items={MERIDIEMS}
            index={pm ? 1 : 0}
            onChange={(i) => setPm(i === 1)}
            accessibilityLabel="오전 오후"
          />
          <WheelColumn
            width={70}
            items={HOURS}
            index={hour12 % 12}
            onChange={(i) => setHour12(i === 0 ? 12 : i)}
            accessibilityLabel="시"
          />
          <AppText variant="sheetTitle">:</AppText>
          <WheelColumn
            width={70}
            items={MINUTES}
            index={minute / 5}
            onChange={(i) => setMinute(i * 5)}
            accessibilityLabel="분"
          />
        </View>
      </View>
      <Button
        label="저장"
        size="sheet"
        onPress={() => onSave(fromTimeParts({ pm, hour12, minute }))}
      />
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    marginTop: spacing.xs,
    marginBottom: spacing.xxl,
  },
  wheel: {
    marginVertical: spacing.lg,
    justifyContent: 'center',
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
});
