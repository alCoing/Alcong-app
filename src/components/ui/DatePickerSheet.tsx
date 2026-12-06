import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { WHEEL_HEIGHT, WheelColumn, WheelHighlight } from '@/components/ui/WheelPicker';

type Props = {
  open: boolean;
  onClose: () => void;
  /** 처음 보일 날짜 YYYY-MM-DD (없으면 오늘) */
  value?: string | null;
  /** 저장을 누르면 YYYY-MM-DD */
  onConfirm: (date: string) => void;
  title?: string;
  confirmLabel?: string;
  /** 고를 수 있는 가장 늦은 날 (기본 오늘 — 미래 날짜 막기) */
  maxDate?: string;
  /** 고를 수 있는 가장 이른 해 (기본 2000) */
  minYear?: number;
};

const pad = (n: number) => String(n).padStart(2, '0');

/** 사귄 날짜 선택 시트 (Figma 143:242: 연도 . 월 . 일 휠) */
export function DatePickerSheet({ open, onClose, title = '사귄 날짜', ...rest }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {/* 시트가 열릴 때마다 내용이 새로 만들어져 value로 초기화됨 */}
      <DatePickerBody onClose={onClose} {...rest} />
    </Sheet>
  );
}

function DatePickerBody({
  onClose,
  value,
  onConfirm,
  confirmLabel = '저장',
  maxDate,
  minYear = 2000,
}: Omit<Props, 'open' | 'title'>) {
  const max = useMemo(() => dayjs(maxDate ?? undefined).startOf('day'), [maxDate]);
  const [year, setYear] = useState(() => (value ? dayjs(value) : max).year());
  const [month, setMonth] = useState(() => (value ? dayjs(value) : max).month() + 1);
  const [day, setDay] = useState(() => (value ? dayjs(value) : max).date());

  const years = useMemo(
    () => Array.from({ length: max.year() - minYear + 1 }, (_, i) => minYear + i),
    [max, minYear],
  );
  const maxMonth = year === max.year() ? max.month() + 1 : 12;
  const months = Array.from({ length: maxMonth }, (_, i) => i + 1);
  const daysInMonth = dayjs(`${year}-${pad(month)}-01`).daysInMonth();
  const maxDay = year === max.year() && month === max.month() + 1 ? max.date() : daysInMonth;
  const days = Array.from({ length: maxDay }, (_, i) => i + 1);

  // 해·달이 바뀌어 범위를 넘으면 끝 값으로 맞춤
  const safeMonth = Math.min(month, maxMonth);
  const safeDay = Math.min(day, maxDay);

  return (
    <>
      <View style={styles.wheel}>
        <WheelHighlight />
        <View style={styles.columns}>
          <WheelColumn
            width={110}
            items={years.map(String)}
            index={years.indexOf(year)}
            onChange={(i) => setYear(years[i])}
            accessibilityLabel="연도"
          />
          <AppText variant="sheetTitle">.</AppText>
          <WheelColumn
            width={70}
            items={months.map(pad)}
            index={safeMonth - 1}
            onChange={(i) => setMonth(i + 1)}
            accessibilityLabel="월"
          />
          <AppText variant="sheetTitle">.</AppText>
          <WheelColumn
            width={70}
            items={days.map(pad)}
            index={safeDay - 1}
            onChange={(i) => setDay(i + 1)}
            accessibilityLabel="일"
          />
        </View>
      </View>
      <Button
        label={confirmLabel}
        size="sheet"
        onPress={() => {
          onConfirm(`${year}-${pad(safeMonth)}-${pad(safeDay)}`);
          onClose();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  wheel: {
    height: WHEEL_HEIGHT,
    justifyContent: 'center',
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
