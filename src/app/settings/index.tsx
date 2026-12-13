import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DatePickerSheet } from '@/components/ui/DatePickerSheet';
import { ErrorState } from '@/components/ui/ErrorState';
import { ListGroup, ListRow, SectionHeader } from '@/components/ui/List';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Toggle } from '@/components/ui/Toggle';
import { capabilities } from '@/data';
import { useDeleteAccount, useSignOut } from '@/features/auth/hooks/useSession';
import { useCouple, useDisconnect, useUpdateCoupleInfo } from '@/features/couple/hooks/useCouple';
import { usePartnerName } from '@/features/couple/hooks/usePartnerName';
import { PinSetupModal, type PinSetupMode } from '@/features/lock/components/PinSetupModal';
import { useLockStore } from '@/features/lock/store';
import {
  useNotificationSettings,
  useUpdateNotificationSettings,
} from '@/features/notification/hooks/useNotifications';
import { TextEditSheet, TimePickerSheet } from '@/features/settings/components/SettingSheets';
import {
  useMe,
  useUpdateCouplePhoto,
  useUpdateName,
  useUpdatePhoto,
} from '@/features/settings/hooks/useProfile';
import { formatAlarmTime } from '@/features/settings/time';
import { formatDate } from '@/lib/date';
import { josa } from '@/lib/text';
import { colors, spacing } from '@/theme';
import type { NotifKind, Provider } from '@/types';

const PROVIDER_LABEL: Record<Provider, string> = {
  kakao: '카카오 계정',
  apple: 'Apple 계정',
  google: 'Google 계정',
};

/** 알림 토글 (Figma 143:122 순서와 문구) */
const NOTIF_ROWS: readonly { kind: NotifKind; title: string; description: string }[] = [
  { kind: 'drawing', title: '그림 도착', description: '상대가 그림을 보내면' },
  { kind: 'chat', title: '채팅', description: '새 메시지가 오면' },
  { kind: 'topic', title: '오늘의 주제', description: '주제 도착, 상대 제출, 마감 2시간 전, 공개' },
  {
    kind: 'drawingNow',
    title: '그리는 중',
    description: '상대가 캔버스에 들어오면 (10분에 한 번)',
  },
  { kind: 'pet', title: '펫', description: '펫이 배고프면' },
  { kind: 'anniversary', title: '기념일', description: '100일, 1주년 등 당일' },
  { kind: 'couple', title: '커플 연결', description: '연결 해제 등' },
];

type Sheet = 'name' | 'nickname' | 'startedAt' | 'topicTime' | null;
type Dialog = 'disconnect' | 'logout' | 'withdraw' | null;

/** 이미지 하나 고르기. 취소하면 null */
async function pickImage(): Promise<string | null> {
  try {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    return res.canceled ? null : (res.assets[0]?.uri ?? null);
  } catch {
    Alert.alert('사진을 열지 못했어요', '설정에서 사진 접근을 허용해 주세요.');
    return null;
  }
}

const onFail = (title: string) => () => Alert.alert(title, '잠시 뒤에 다시 해 주세요.');

/** 설정 (Figma 143:2, 143:122, 시트 143:242·143:373, 다이얼로그 143:504·143:657·143:799) */
export default function SettingsScreen() {
  const meQuery = useMe();
  const me = meQuery.data;
  const { data: couple } = useCouple();
  const settingsQuery = useNotificationSettings();
  const settings = settingsQuery.data;
  const partnerName = usePartnerName();
  const lockEnabled = useLockStore((s) => s.enabled);

  const updateName = useUpdateName();
  const updatePhoto = useUpdatePhoto();
  const updateCouplePhoto = useUpdateCouplePhoto();
  const updateCouple = useUpdateCoupleInfo();
  const updateSettings = useUpdateNotificationSettings();
  const disconnect = useDisconnect();
  const signOut = useSignOut();
  const deleteAccount = useDeleteAccount();

  const [sheet, setSheet] = useState<Sheet>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [pinMode, setPinMode] = useState<PinSetupMode | null>(null);

  if (!me || !settings) {
    const failed = (meQuery.isError && !me) || (settingsQuery.isError && !settings);
    return (
      <SafeAreaView style={[styles.container, styles.center]}>
        {failed ? (
          <ErrorState
            retrying={meQuery.isRefetching || settingsQuery.isRefetching}
            onRetry={() => {
              void meQuery.refetch();
              void settingsQuery.refetch();
            }}
          />
        ) : (
          <ActivityIndicator color={colors.primary} />
        )}
      </SafeAreaView>
    );
  }

  const partnerRealName = couple?.partner.name ?? '상대';

  const changeMyPhoto = () => {
    const pick = async () => {
      const uri = await pickImage();
      if (uri) updatePhoto.mutate(uri, { onError: onFail('사진을 바꾸지 못했어요') });
    };
    if (!me.photo || !capabilities.removePhoto) return void pick();
    Alert.alert('프로필 사진', undefined, [
      { text: '사진 고르기', onPress: () => void pick() },
      {
        text: '사진 지우기',
        style: 'destructive',
        onPress: () => updatePhoto.mutate(null, { onError: onFail('사진을 지우지 못했어요') }),
      },
      { text: '취소', style: 'cancel' },
    ]);
  };

  const changeHomePhoto = () => {
    const pick = async () => {
      const uri = await pickImage();
      if (uri) updateCouplePhoto.mutate(uri, { onError: onFail('사진을 바꾸지 못했어요') });
    };
    if (!couple?.photo || !capabilities.removePhoto) return void pick();
    Alert.alert('홈 우리 사진', undefined, [
      { text: '사진 고르기', onPress: () => void pick() },
      {
        text: '낙서로 되돌리기',
        onPress: () =>
          updateCouplePhoto.mutate(null, { onError: onFail('사진을 바꾸지 못했어요') }),
      },
      { text: '취소', style: 'cancel' },
    ]);
  };

  const toggleNotif = (kind: NotifKind, on: boolean) =>
    updateSettings.mutate(
      { enabled: { ...settings.enabled, [kind]: on } },
      { onError: onFail('알림 설정을 바꾸지 못했어요') },
    );

  const confirmDialog = () => {
    const done = { onSettled: () => setDialog(null) };
    if (dialog === 'disconnect') {
      disconnect.mutate(undefined, { ...done, onError: onFail('연결을 끊지 못했어요') });
    } else if (dialog === 'logout') {
      signOut.mutate(undefined, {
        ...done,
        onError: onFail('로그아웃하지 못했어요'),
      });
    } else if (dialog === 'withdraw') {
      deleteAccount.mutate(undefined, {
        ...done,
        onError: onFail('탈퇴하지 못했어요'),
      });
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <ScreenHeader title="설정" back />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionHeader title="내 계정" />
        <ListGroup>
          <ListRow
            title="프로필 사진"
            onPress={changeMyPhoto}
            right={
              <View style={styles.photoRight}>
                <Avatar name={me.name} photo={me.photo} size={32} />
                <Chip tone="pinkTexture" height={26} textVariant="footnote" onPress={changeMyPhoto}>
                  변경
                </Chip>
              </View>
            }
          />
          <ListRow title="이름" value={me.name} onPress={() => setSheet('name')} />
          <ListRow title="로그인" value={PROVIDER_LABEL[me.provider]} />
        </ListGroup>

        {couple ? (
          <>
            <SectionHeader title="커플 정보" style={styles.section} />
            <ListGroup>
              <ListRow
                title="홈 우리 사진"
                value={couple.photo ? '사진' : '낙서'}
                onPress={changeHomePhoto}
              />
              <ListRow
                title="사귄 날짜"
                value={couple.startedAt ? formatDate(couple.startedAt) : '정하기'}
                onPress={() => setSheet('startedAt')}
              />
              <ListRow
                title={`${partnerRealName}님 애칭`}
                description="바꾸면 내 화면과 위젯에도 바로 반영돼요."
                value={couple.partnerNickname || '없음'}
                onPress={() => setSheet('nickname')}
              />
            </ListGroup>
          </>
        ) : null}

        <SectionHeader title="알림" style={styles.section} />
        <ListGroup>
          {NOTIF_ROWS.map((r) => (
            <ListRow
              key={r.kind}
              title={r.title}
              description={r.description}
              right={
                <Toggle
                  value={settings.enabled[r.kind]}
                  onChange={(on) => toggleNotif(r.kind, on)}
                  accessibilityLabel={`${r.title} 알림`}
                />
              }
            />
          ))}
          <ListRow
            title="오늘의 주제 알림 시간"
            value={formatAlarmTime(settings.topicTime)}
            onPress={() => setSheet('topicTime')}
          />
        </ListGroup>

        <SectionHeader title="보안" style={styles.section} />
        <ListGroup>
          <ListRow
            title="앱 잠금"
            description="앱을 열 때 4자리 비밀번호를 물어봐요"
            right={
              <Toggle
                value={lockEnabled}
                onChange={(on) => setPinMode(on ? 'enable' : 'disable')}
                accessibilityLabel="앱 잠금"
              />
            }
          />
          {lockEnabled ? (
            <ListRow title="비밀번호 바꾸기" onPress={() => setPinMode('change')} />
          ) : null}
        </ListGroup>

        <SectionHeader title="계정 관리" style={styles.section} />
        <ListGroup>
          {couple ? (
            <ListRow title="커플 연결 해제" onPress={() => setDialog('disconnect')} />
          ) : null}
          <ListRow title="로그아웃" onPress={() => setDialog('logout')} />
          <ListRow title="회원 탈퇴" danger onPress={() => setDialog('withdraw')} />
        </ListGroup>

        <AppText variant="footnote" color="inkFaint" align="center" style={styles.section}>
          알콩 · 둘이서 쓰는 그림일기
        </AppText>
      </ScrollView>

      <TextEditSheet
        open={sheet === 'name'}
        onClose={() => setSheet(null)}
        title="이름"
        value={me.name}
        helper="상대 화면에 보이는 내 이름이에요."
        onSave={(name) => updateName.mutate(name, { onError: onFail('이름을 바꾸지 못했어요') })}
      />
      <TextEditSheet
        open={sheet === 'nickname'}
        onClose={() => setSheet(null)}
        title={`${partnerRealName}님 애칭`}
        value={couple?.partnerNickname ?? ''}
        placeholder={partnerRealName}
        helper="바꾸면 내 화면과 위젯에도 바로 반영돼요."
        allowEmpty
        onSave={(nick) =>
          updateCouple.mutate(
            { partnerNickname: nick || null },
            { onError: onFail('애칭을 바꾸지 못했어요') },
          )
        }
      />
      <DatePickerSheet
        open={sheet === 'startedAt'}
        onClose={() => setSheet(null)}
        value={couple?.startedAt}
        onConfirm={(date) =>
          updateCouple.mutate({ startedAt: date }, { onError: onFail('날짜를 바꾸지 못했어요') })
        }
      />
      <TimePickerSheet
        open={sheet === 'topicTime'}
        onClose={() => setSheet(null)}
        value={settings.topicTime}
        onSave={(topicTime) =>
          updateSettings.mutate({ topicTime }, { onError: onFail('시간을 바꾸지 못했어요') })
        }
      />

      <ConfirmDialog
        open={dialog === 'disconnect'}
        doodle="disconnect"
        title={`${josa(partnerName, '과', '와')} 연결을 끊을까요?`}
        body="연결을 끊으면 펫, 그림, 채팅을 볼 수 없게 돼요."
        confirmLabel="계속"
        loading={disconnect.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={confirmDialog}
      />
      <ConfirmDialog
        open={dialog === 'logout'}
        doodle="logout"
        title="로그아웃할까요?"
        body="다시 로그인하면 그대로 이어서 쓸 수 있어요."
        confirmLabel="로그아웃"
        loading={signOut.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={confirmDialog}
      />
      <ConfirmDialog
        open={dialog === 'withdraw'}
        doodle="withdraw"
        title="정말 탈퇴할까요?"
        body={`계정과 개인 데이터가 모두 삭제되고 되돌릴 수 없어요.${
          couple ? ` 커플 연결도 자동으로 해제되고 ${partnerName}에게 알림이 가요.` : ''
        }`}
        confirmLabel="탈퇴하기"
        loading={deleteAccount.isPending}
        onCancel={() => setDialog(null)}
        onConfirm={confirmDialog}
      />

      <PinSetupModal mode={pinMode} onClose={() => setPinMode(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  section: {
    marginTop: spacing.xl,
  },
  photoRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
