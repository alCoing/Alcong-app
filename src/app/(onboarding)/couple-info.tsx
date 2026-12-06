import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { DatePickerSheet } from '@/components/ui/DatePickerSheet';
import { TextField } from '@/components/ui/TextField';
import { OnboardingLayout } from '@/features/auth/components/OnboardingLayout';
import { useCouple, useUpdateCoupleInfo } from '@/features/couple/hooks/useCouple';
import { dateKey, formatDate } from '@/lib/date';
import { spacing } from '@/theme';

/** 애칭 최대 글자 수 (Figma 136:182 "0/10") */
const NICKNAME_MAX = 10;

/**
 * 커플 정보 입력 (Figma 136:134).
 * 상대가 먼저 입력한 값이 있으면 채워서 보여 줍니다 (`couple.updated` 이벤트로 갱신).
 */
export default function CoupleInfoScreen() {
  const couple = useCouple().data;
  const update = useUpdateCoupleInfo();
  const partner = couple?.partner.name ?? '';

  // 내가 고른 날짜. 아직 안 골랐으면 상대가 입력한 값을 보여 줌
  const [picked, setPicked] = useState<string | null>(null);
  const startedAt = picked ?? couple?.startedAt ?? null;
  const [nickname, setNickname] = useState(couple?.partnerNickname ?? '');
  const [dateOpen, setDateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!startedAt) return;
    update.mutate(
      { startedAt, partnerNickname: nickname.trim() || null },
      { onError: (e) => setError(e instanceof Error ? e.message : '저장하지 못했어요') },
    );
  };

  return (
    <OnboardingLayout
      step={1}
      title={`${partner}님과 연결됐어요!\n우리 정보를 알려 주세요`}
      subtitle={`입력한 정보는 ${partner}님 화면에도 바로 반영돼요.`}
      subtitleSize="body"
      footer={
        <Button label="다음" disabled={!startedAt} loading={update.isPending} onPress={submit} />
      }>
      <View style={styles.fields}>
        <TextField
          label="사귄 날짜"
          placeholder="연도. 월. 일"
          value={startedAt ? formatDate(startedAt).replaceAll('.', '. ') : ''}
          onPressField={() => setDateOpen(true)}
          helper="홈과 위젯에 D+N으로 표시돼요"
          error={error}
          showCounter={false}
        />
        <TextField
          label={`${partner}님을 부를 애칭 (선택)`}
          placeholder={`예: 자기, 콩이 (비우면 '${partner}')`}
          value={nickname}
          onChangeText={setNickname}
          maxLength={NICKNAME_MAX}
          helper="채팅, 알림, 위젯, 홈에 이 이름으로 보여요"
          returnKeyType="done"
        />
      </View>

      <DatePickerSheet
        open={dateOpen}
        onClose={() => setDateOpen(false)}
        value={startedAt}
        maxDate={dateKey()}
        confirmLabel="선택"
        onConfirm={(date) => {
          setPicked(date);
          setError(null);
        }}
      />
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: spacing.xl,
  },
});
