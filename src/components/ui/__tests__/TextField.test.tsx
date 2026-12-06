import { render, screen } from '@testing-library/react-native';

import { TextField } from '@/components/ui/TextField';

describe('TextField', () => {
  it('maxLength가 있으면 글자 수를 보여 준다 (한글은 한 글자씩)', async () => {
    await render(<TextField label="애칭" value="자기" maxLength={10} onChangeText={() => {}} />);

    expect(screen.getByText('2/10')).toBeOnTheScreen();
  });

  it('오류가 있으면 안내 문구 대신 오류를 보여 준다', async () => {
    await render(
      <TextField
        value=""
        helper="안내 문구"
        error="이름을 입력해 주세요"
        onChangeText={() => {}}
      />,
    );

    expect(screen.getByText('이름을 입력해 주세요')).toBeOnTheScreen();
    expect(screen.queryByText('안내 문구')).toBeNull();
  });
});
