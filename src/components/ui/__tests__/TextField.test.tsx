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

  it('보이는 라벨과 안내 문구를 화면 읽기에 연결한다', async () => {
    await render(<TextField label="애칭" helper="10자까지 쓸 수 있어요" value="" />);

    const input = screen.getByLabelText('애칭');
    expect(input.props.accessibilityHint).toBe('10자까지 쓸 수 있어요');
  });

  it('눌러서 여는 필드는 라벨과 지금 값을 함께 읽는다', async () => {
    await render(<TextField label="사귄 날짜" value="2026.09.01" onPressField={jest.fn()} />);

    expect(screen.getByRole('button', { name: '사귄 날짜, 2026.09.01' })).toBeOnTheScreen();
  });
});
