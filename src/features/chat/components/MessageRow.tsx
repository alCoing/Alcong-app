import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { PencilTexture } from '@/components/ui/PencilTexture';
import { formatTime } from '@/lib/time';
import { borderWidth, colors, spacing } from '@/theme';
import type { Message } from '@/types';

import type { PendingMessage } from '../rows';
import { findSticker, STICKER_SIZE } from '../stickers';

type Props = {
  message: Message;
  pending?: PendingMessage;
  partnerName: string;
  partnerPhoto?: string | null;
  showAvatar: boolean;
  showTime: boolean;
  /** 실패한 메시지를 눌렀을 때 */
  onPressFailed?: (tempId: string) => void;
};

const AVATAR = 32;
const MEDIA = 180;
const STICKER_SCALE = 1.4;

/**
 * 메시지 한 줄 (Figma 131:152).
 * 내 말풍선은 오른쪽 연한 핑크 + 텍스처(오른쪽 아래 모서리 4), 상대는 왼쪽 흰색(왼쪽 위 4) + 프로필.
 * 시각은 말풍선 옆 아래, 상대가 아직 안 읽은 내 메시지는 "1".
 */
export function MessageRow({
  message,
  pending,
  partnerName,
  partnerPhoto,
  showAvatar,
  showTime,
  onPressFailed,
}: Props) {
  const mine = message.author === 'me';
  const failed = pending?.status === 'failed';

  const meta = (
    <View style={[styles.meta, mine ? styles.metaMine : null]}>
      {pending ? (
        failed ? (
          <AppText variant="footnote" color="primary">
            전송 실패
          </AppText>
        ) : (
          <AppText variant="footnote" color="inkFaint">
            보내는 중
          </AppText>
        )
      ) : (
        <>
          {mine && !message.readAt ? (
            <AppText variant="footnote" color="primary" accessibilityLabel="안 읽음">
              1
            </AppText>
          ) : null}
          {showTime ? (
            <AppText variant="footnote" color="inkSecondary">
              {formatTime(message.createdAt)}
            </AppText>
          ) : null}
        </>
      )}
    </View>
  );

  const body = <MessageBody message={message} mine={mine} />;

  return (
    <View
      style={[styles.row, mine ? styles.rowMine : null]}
      accessible={!failed}
      accessibilityLabel={describe(message, mine ? '나' : partnerName)}>
      {!mine ? (
        showAvatar ? (
          <Avatar name={partnerName} photo={partnerPhoto} size={AVATAR} tone="primaryLight" />
        ) : (
          <View style={styles.avatarSpace} />
        )
      ) : null}
      {mine ? meta : null}
      {failed && pending ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${describe(message, '나')}, 전송 실패, 눌러서 다시 보내기`}
          onPress={() => onPressFailed?.(pending.tempId)}
          style={styles.failed}>
          <View style={styles.retryBadge}>
            <AppText variant="footnote" color="white">
              !
            </AppText>
          </View>
          {body}
        </Pressable>
      ) : (
        <View style={pending ? styles.sending : null}>{body}</View>
      )}
      {!mine ? meta : null}
    </View>
  );
}

function MessageBody({ message, mine }: { message: Message; mine: boolean }) {
  switch (message.kind) {
    case 'sticker': {
      const s = findSticker(message.sticker);
      if (!s) return <Bubble mine={mine} text="(스티커)" />;
      return (
        <s.Svg
          width={STICKER_SIZE.width * STICKER_SCALE}
          height={STICKER_SIZE.height * STICKER_SCALE}
        />
      );
    }
    case 'image':
    case 'drawing':
      return message.image ? (
        <View style={[styles.media, message.kind === 'drawing' ? styles.drawing : null]}>
          <Image
            source={message.image}
            style={StyleSheet.absoluteFill}
            contentFit={message.kind === 'drawing' ? 'contain' : 'cover'}
          />
        </View>
      ) : (
        <Bubble mine={mine} text={message.kind === 'drawing' ? '(그림)' : '(사진)'} />
      );
    default:
      return <Bubble mine={mine} text={message.text ?? ''} />;
  }
}

function Bubble({ mine, text }: { mine: boolean; text: string }) {
  return (
    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubblePartner]}>
      {mine ? <PencilTexture /> : null}
      <AppText>{text}</AppText>
    </View>
  );
}

function describe(m: Message, who: string): string {
  const what =
    m.kind === 'sticker'
      ? `${findSticker(m.sticker)?.label ?? ''} 스티커`
      : m.kind === 'image'
        ? '사진'
        : m.kind === 'drawing'
          ? '그림'
          : (m.text ?? '');
  return `${who}: ${what}, ${formatTime(m.createdAt)}`;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    paddingHorizontal: spacing.screen,
  },
  rowMine: {
    justifyContent: 'flex-end',
  },
  avatarSpace: {
    width: AVATAR,
  },
  meta: {
    alignItems: 'flex-start',
    paddingBottom: 1,
  },
  metaMine: {
    alignItems: 'flex-end',
  },
  bubble: {
    maxWidth: 250,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    borderRadius: 16,
    overflow: 'hidden',
  },
  bubbleMine: {
    backgroundColor: colors.primarySoft,
    borderBottomRightRadius: 4,
  },
  bubblePartner: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 4,
  },
  media: {
    width: MEDIA,
    height: MEDIA,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: borderWidth.hairline,
    borderColor: colors.line,
    backgroundColor: colors.photo,
  },
  drawing: {
    backgroundColor: colors.surface,
  },
  sending: {
    opacity: 0.6,
  },
  failed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  retryBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
