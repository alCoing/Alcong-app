import * as Clipboard from 'expo-clipboard';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useNow } from '@/hooks/useNow';
import { inviteLink } from '@/lib/inviteCode';
import { formatRemaining } from '@/lib/time';
import { spacing } from '@/theme';
import type { Invite } from '@/types';

type Props = {
  invite: Invite | undefined;
  /** 만료되면 새 코드 요청 */
  onExpired: () => void;
};

/** 내 초대 코드 카드 (Figma Code Card 136:15) */
export function MyCodeCard({ invite, onExpired }: Props) {
  const t = useNow();
  const [copied, setCopied] = useState(false);
  const remain = invite ? invite.expiresAt - t : 0;

  useEffect(() => {
    if (invite && remain <= 0) onExpired();
  }, [invite, remain, onExpired]);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    if (!invite) return;
    await Clipboard.setStringAsync(invite.code);
    setCopied(true);
  };

  const share = () => {
    if (!invite) return;
    Share.share({
      message: `알콩에서 같이 데이트 기록 남겨요! 초대 코드: ${invite.code}\n${inviteLink(invite.code)}`,
    });
  };

  return (
    <Card rounded="buttonLarge" style={styles.card}>
      <AppText color="inkTertiary" align="center">
        내 초대 코드
      </AppText>
      <AppText variant="code" align="center" selectable accessibilityLabel={invite?.code}>
        {invite?.code ?? '······'}
      </AppText>
      <AppText variant="label" color="inkSecondary" align="center">
        {invite ? `${formatRemaining(remain)} 뒤 만료` : ' '}
      </AppText>
      <View style={styles.buttons}>
        <Button
          label={copied ? '복사했어요' : '코드 복사'}
          variant="outline"
          size="half"
          disabled={!invite}
          onPress={copy}
          style={styles.button}
        />
        <Button
          label="링크 공유"
          size="half"
          disabled={!invite}
          onPress={share}
          style={styles.button}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    gap: spacing.xxs,
  },
  buttons: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  button: {
    flex: 1,
  },
});
