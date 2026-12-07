import { render, screen } from '@testing-library/react-native';

import { AppText, FONT_SCALE_MAX, maxFontScaleFor } from '@/components/ui/AppText';
import { colors, fontFamily, typography } from '@/theme';

describe('AppText', () => {
  it('손글씨 폰트와 기본 색상(ink), 기본 크기(body)를 적용한다', async () => {
    await render(<AppText>우리가 만난 지</AppText>);

    expect(screen.getByText('우리가 만난 지')).toHaveStyle({
      fontFamily: fontFamily.hand,
      color: colors.ink,
      fontSize: typography.body.fontSize,
    });
  });

  it('variant와 color 토큰을 적용한다', async () => {
    await render(
      <AppText variant="title" color="primary">
        알콩
      </AppText>,
    );

    expect(screen.getByText('알콩')).toHaveStyle({
      color: colors.primary,
      fontSize: typography.title.fontSize,
    });
  });

  it('큰 글자는 시스템 글자 확대를 조금만, 본문은 더 많이 따른다', () => {
    expect(maxFontScaleFor('hero')).toBe(FONT_SCALE_MAX.large);
    expect(maxFontScaleFor('dialogTitle')).toBe(FONT_SCALE_MAX.large);
    expect(maxFontScaleFor('headline')).toBe(FONT_SCALE_MAX.normal);
    expect(maxFontScaleFor('body')).toBe(FONT_SCALE_MAX.normal);
  });

  it('variant에 맞는 확대 상한을 넣고, props로 덮어쓸 수 있다', async () => {
    await render(
      <>
        <AppText variant="pageTitle">제목</AppText>
        <AppText maxFontSizeMultiplier={2}>본문</AppText>
      </>,
    );

    expect(screen.getByText('제목').props.maxFontSizeMultiplier).toBe(FONT_SCALE_MAX.large);
    expect(screen.getByText('본문').props.maxFontSizeMultiplier).toBe(2);
  });
});
