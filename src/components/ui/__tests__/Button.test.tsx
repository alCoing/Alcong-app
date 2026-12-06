import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '@/components/ui/Button';

describe('Button', () => {
  it('누르면 onPress를 부른다', async () => {
    const onPress = jest.fn();
    await render(<Button label="연결하기" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: '연결하기' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('비활성일 때는 누를 수 없다', async () => {
    const onPress = jest.fn();
    await render(<Button label="연결하기" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByRole('button', { name: '연결하기' }));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '연결하기' })).toBeDisabled();
  });

  it('로딩 중에는 라벨 대신 로딩 표시를 보이고 누를 수 없다', async () => {
    const onPress = jest.fn();
    await render(<Button label="다음" onPress={onPress} loading />);

    expect(screen.queryByText('다음')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '다음' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
