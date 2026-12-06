import { SignedPolaroid } from '@/components/ui/SignedPolaroid';
import { josa } from '@/lib/text';
import type { Drawing } from '@/types';

import { formatShortDate } from '../format';

type Props = {
  drawing: Drawing;
  /** 카드 폭 (Figma 172) */
  width: number;
  /** 아바타 글자에 쓸 이름 */
  authorName: string;
  /** 카드에 보이는 이름 ("나", 애칭) */
  authorLabel: string;
  onPress: () => void;
};

/** 그림 기록 폴라로이드 (Figma 138:560) */
export function DrawingCard({ drawing, width, authorName, authorLabel, onPress }: Props) {
  const mine = drawing.author === 'me';
  const date = formatShortDate(drawing.createdAt);

  return (
    <SignedPolaroid
      width={width}
      image={drawing.image}
      name={authorName}
      label={authorLabel}
      caption={date}
      tone={mine ? 'primaryPale' : 'primaryLight'}
      onPress={onPress}
      accessibilityLabel={`${mine ? '내가' : josa(authorLabel, '이', '가')} 보낸 그림, ${date}`}
    />
  );
}
