import { Redirect, Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Doodle, type DoodleName } from '@/components/doodle/Doodle';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { CodeInput } from '@/components/ui/CodeInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DatePickerSheet } from '@/components/ui/DatePickerSheet';
import { ListGroup, ListRow, SectionHeader } from '@/components/ui/List';
import { MonthCalendar } from '@/components/ui/MonthCalendar';
import { PageHeading } from '@/components/ui/PageHeading';
import { Polaroid } from '@/components/ui/Polaroid';
import { ProgressSteps } from '@/components/ui/ProgressSteps';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentTab } from '@/components/ui/SegmentTab';
import { Sheet } from '@/components/ui/Sheet';
import { SpeechBubble } from '@/components/ui/SpeechBubble';
import { StatBar } from '@/components/ui/StatBar';
import { StickyNote } from '@/components/ui/StickyNote';
import { TextField } from '@/components/ui/TextField';
import { TextLink } from '@/components/ui/TextLink';
import { Toggle } from '@/components/ui/Toggle';
import { WeekStrip } from '@/components/ui/WeekStrip';
import { colors, spacing, typography, type TypographyToken } from '@/theme';

const DOODLES: DoodleName[] = [
  'waiting',
  'thinking',
  'oops',
  'eggArrived',
  'disconnect',
  'logout',
  'withdraw',
];

/**
 * 공통 컴포넌트 카탈로그 (개발 모드 전용).
 * 새 공통 컴포넌트를 만들면 여기에 모든 상태를 추가하고 Figma와 비교합니다.
 */
export default function CatalogScreen() {
  const [segment, setSegment] = useState<'make' | 'enter'>('make');
  const [code, setCode] = useState('');
  const [errorCode, setErrorCode] = useState('XPRD24');
  const [nickname, setNickname] = useState('');
  const [toggleOn, setToggleOn] = useState(true);
  const [toggleOff, setToggleOff] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetNickname, setSheetNickname] = useState('자기');
  const [dateOpen, setDateOpen] = useState(false);
  const [date, setDate] = useState('2026-08-20');
  const [dialogOpen, setDialogOpen] = useState(false);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ScreenHeader
          title="컴포넌트 카탈로그"
          back
          right={
            <Chip textVariant="label" onPress={() => {}}>
              기록 ›
            </Chip>
          }
        />

        <Section title="글자 (AppText)">
          {(Object.keys(typography) as TypographyToken[]).map((v) => (
            <AppText key={v} variant={v} numberOfLines={1}>
              {v} {typography[v].fontSize} 우리가 만난 지
            </AppText>
          ))}
        </Section>

        <Section title="색상">
          <View style={styles.swatches}>
            {Object.entries(colors).map(([name, value]) => (
              <View key={name} style={styles.swatch}>
                <View style={[styles.swatchColor, { backgroundColor: value }]} />
                <AppText variant="footnote" color="inkSecondary">
                  {name}
                </AppText>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Button">
          <Button label="카카오로 시작하기" variant="kakao" size="login" />
          <Button label="Apple로 시작하기" variant="apple" size="login" />
          <Button label="Google로 시작하기" variant="outline" size="login" />
          <Button label="연결하기" />
          <Button label="연결하기" disabled />
          <Button label="다음" loading />
          <View style={styles.row}>
            <Button label="코드 복사" variant="outline" size="half" style={styles.flex} />
            <Button label="링크 공유" size="half" style={styles.flex} />
          </View>
          <Button label="제출하기" size="medium" />
          <Button label="그리기 →" size="pill" />
        </Section>

        <Section title="Chip">
          <View style={styles.row}>
            <Chip tone="warm" height={26} textVariant="footnote">
              26.11.25 수
            </Chip>
            <Chip height={30}>민지 ♥ 자기</Chip>
            <Chip tone="pink">🔥 5일</Chip>
            <Chip tone="pinkTexture" height={24} textVariant="footnote">
              5일 연속
            </Chip>
            <Chip tone="green" textVariant="callout">
              Lv.3 아기
            </Chip>
          </View>
        </Section>

        <Section title="Avatar">
          <View style={styles.row}>
            <Avatar name="민지" />
            <Avatar name="준호" tone="primaryLight" size={22} />
          </View>
        </Section>

        <Section title="온보딩: ProgressSteps, PageHeading">
          <ProgressSteps steps={['커플 연결', '커플 정보', '펫 받기']} current={1} />
          <PageHeading
            title={'민지님, 반가워요\n상대와 연결해 주세요'}
            subtitle="한 명이 코드를 만들고, 다른 한 명이 입력하면 연결돼요."
          />
        </Section>

        <Section title="SegmentTab">
          <SegmentTab
            value={segment}
            onChange={setSegment}
            options={[
              { value: 'make', label: '내 코드 만들기' },
              { value: 'enter', label: '코드 입력하기' },
            ]}
          />
        </Section>

        <Section title="CodeInput (입력 / 오류)">
          <CodeInput value={code} onChange={setCode} />
          <CodeInput
            value={errorCode}
            onChange={setErrorCode}
            error="만료된 코드예요. 상대에게 새 코드를 받아 주세요. (1/5)"
          />
        </Section>

        <Section title="TextField">
          <TextField
            label="준호님을 부를 애칭 (선택)"
            placeholder="예: 자기, 콩이 (비우면 '준호')"
            helper="채팅, 알림, 위젯, 홈에 이 이름으로 보여요"
            maxLength={10}
            value={nickname}
            onChangeText={setNickname}
          />
          <TextField
            label="사귄 날짜"
            placeholder="연도. 월. 일"
            helper="홈과 위젯에 D+N으로 표시돼요"
            value={date.replaceAll('-', '. ')}
            onPressField={() => setDateOpen(true)}
          />
        </Section>

        <Section title="TextLink">
          <TextLink label="다른 계정으로 로그인" onPress={() => {}} />
        </Section>

        <Section title="설정 목록: SectionHeader, ListGroup, ListRow, Toggle">
          <View style={styles.bleed}>
            <SectionHeader title="내 계정" />
            <ListGroup>
              <ListRow title="이름" value="민지" onPress={() => {}} />
              <ListRow title="로그인" value="카카오 계정" />
            </ListGroup>
            <SectionHeader title="알림" style={styles.sectionGap} />
            <ListGroup>
              <ListRow
                title="그림 도착"
                description="상대가 그림을 보내면"
                right={<Toggle value={toggleOn} onChange={setToggleOn} />}
              />
              <ListRow
                title="그리는 중"
                description="상대가 캔버스에 들어오면 (10분에 한 번)"
                right={<Toggle value={toggleOff} onChange={setToggleOff} />}
              />
            </ListGroup>
            <SectionHeader title="계정 관리" style={styles.sectionGap} />
            <ListGroup>
              <ListRow title="로그아웃" onPress={() => setDialogOpen(true)} />
              <ListRow title="회원 탈퇴" danger onPress={() => setDialogOpen(true)} />
            </ListGroup>
          </View>
        </Section>

        <Section title="Sheet, DatePickerSheet, ConfirmDialog">
          <Button
            label="애칭 수정 시트 열기"
            variant="outline"
            onPress={() => setSheetOpen(true)}
          />
          <Button label="날짜 선택 시트 열기" variant="outline" onPress={() => setDateOpen(true)} />
          <Button
            label="확인 다이얼로그 열기"
            variant="outline"
            onPress={() => setDialogOpen(true)}
          />
          <AppText variant="callout" color="inkSecondary">
            고른 날짜: {date}
          </AppText>
        </Section>

        <Section title="Card, SpeechBubble, StickyNote">
          <Card style={styles.cardSample}>
            <AppText variant="callout" color="primary">
              오늘의 주제 · 3시간 43분 남음
            </AppText>
            <AppText variant="display">내 책상 위</AppText>
          </Card>
          <SpeechBubble text="오늘은 '내 책상 위' 그려줘!" />
          <View style={styles.row}>
            <StickyNote title="밥 주기" counter="0/3" onPress={() => {}} />
            <StickyNote title="쓰다듬기" counter="5/5" disabled />
          </View>
        </Section>

        <Section title="Polaroid">
          <View style={styles.row}>
            <Polaroid caption="자기의 그림" date="26.11.20" />
            <Polaroid caption="내 그림" date="26.11.18" size={140} />
          </View>
        </Section>

        <Section title="WeekStrip">
          <Card style={styles.cardSample}>
            <WeekStrip
              days={[
                { label: '수', state: 'missed' },
                { label: '목', state: 'done' },
                { label: '금', state: 'done' },
                { label: '토', state: 'done' },
                { label: '일', state: 'done' },
                { label: '월', state: 'done' },
                { label: '화', state: 'today' },
              ]}
            />
          </Card>
        </Section>

        <Section title="MonthCalendar">
          <MonthCalendar
            month="2026-11-01"
            today="2026-11-23"
            marks={{
              '2026-11-16': 'both',
              '2026-11-17': 'both',
              '2026-11-18': 'one',
              '2026-11-19': 'both',
              '2026-11-20': 'both',
              '2026-11-21': 'both',
              '2026-11-22': 'both',
              '2026-11-23': 'both',
            }}
            onSelectDate={() => {}}
            onPrevMonth={() => {}}
            onNextMonth={() => {}}
          />
        </Section>

        <Section title="StatBar">
          <Card rounded="cardLarge" style={styles.cardSample}>
            <StatBar label="배고픔" ratio={0.35} valueText="35%" color="hunger" />
            <StatBar label="애정도" ratio={0.62} valueText="62%" color="primary" />
            <StatBar label="경험치" ratio={0.6} valueText="60/100" color="leaf" />
          </Card>
        </Section>

        <Section title="Doodle">
          <View style={styles.row}>
            {DOODLES.map((name) => (
              <View key={name} style={styles.doodleItem}>
                <Doodle name={name} width={name === 'eggArrived' ? 240 : 100} />
                <AppText variant="footnote" color="inkSecondary">
                  {name}
                </AppText>
              </View>
            ))}
          </View>
        </Section>
      </ScrollView>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="준호님 애칭">
        <TextField
          inSheet
          value={sheetNickname}
          onChangeText={setSheetNickname}
          maxLength={10}
          helper="바꾸면 자기의 화면과 위젯에도 바로 반영돼요."
        />
        <Button label="저장" size="sheet" onPress={() => setSheetOpen(false)} />
      </Sheet>

      <DatePickerSheet
        open={dateOpen}
        onClose={() => setDateOpen(false)}
        value={date}
        onConfirm={setDate}
      />

      <ConfirmDialog
        open={dialogOpen}
        doodle="disconnect"
        title="자기와 연결을 끊을까요?"
        body="연결을 끊으면 펫, 그림, 채팅을 볼 수 없게 돼요."
        confirmLabel="계속"
        onConfirm={() => setDialogOpen(false)}
        onCancel={() => setDialogOpen(false)}
      />
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="cardTitle" color="inkTertiary">
        {title}
      </AppText>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  content: {
    padding: spacing.screen,
    paddingBottom: 80,
    gap: spacing.xxl,
  },
  section: {
    gap: spacing.sm,
  },
  sectionBody: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  bleed: {
    marginHorizontal: -spacing.screen,
  },
  sectionGap: {
    marginTop: spacing.xl,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  swatch: {
    width: 76,
    gap: 4,
  },
  swatchColor: {
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardSample: {
    padding: 17,
    gap: 12,
  },
  doodleItem: {
    alignItems: 'center',
    gap: 4,
  },
});
