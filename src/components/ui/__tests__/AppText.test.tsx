import { render, screen } from '@testing-library/react-native';

import { AppText } from '@/components/ui/AppText';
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
});
