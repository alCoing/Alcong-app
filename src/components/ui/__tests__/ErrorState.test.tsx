import { fireEvent, render, screen } from '@testing-library/react-native';

import { ErrorState } from '@/components/ui/ErrorState';

describe('ErrorState', () => {
  it('안내 문구를 보여 주고 다시 시도를 누르면 onRetry를 부른다', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState onRetry={onRetry} />);

    expect(screen.getByText('불러오지 못했어요')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('다시 불러오는 중에는 누를 수 없다', async () => {
    const onRetry = jest.fn();
    await render(<ErrorState onRetry={onRetry} retrying />);

    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));

    expect(onRetry).not.toHaveBeenCalled();
  });
});
