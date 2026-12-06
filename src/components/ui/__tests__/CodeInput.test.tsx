import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { CodeInput } from '@/components/ui/CodeInput';

function Harness({
  onComplete,
  normalize,
}: {
  onComplete?: (v: string) => void;
  normalize?: (raw: string) => string;
}) {
  const [value, setValue] = useState('');
  return (
    <CodeInput value={value} onChange={setValue} onComplete={onComplete} normalize={normalize} />
  );
}

describe('CodeInput', () => {
  it('입력을 대문자로 바꿔 칸에 한 글자씩 보여 준다', async () => {
    await render(<Harness />);

    await fireEvent.changeText(screen.getByDisplayValue(''), 'k7m');

    expect(screen.getByText('K')).toBeOnTheScreen();
    expect(screen.getByText('7')).toBeOnTheScreen();
    expect(screen.getByText('M')).toBeOnTheScreen();
  });

  it('6자리를 넘는 입력은 자르고, 다 채우면 onComplete를 부른다', async () => {
    const onComplete = jest.fn();
    await render(<Harness onComplete={onComplete} />);

    await fireEvent.changeText(screen.getByDisplayValue(''), 'k7m2qpxx');

    expect(onComplete).toHaveBeenCalledWith('K7M2QP');
    expect(screen.queryByText('X')).toBeNull();
  });

  it('normalize로 허용하지 않는 문자를 걸러 낸다', async () => {
    const onComplete = jest.fn();
    const onlyAllowed = (raw: string) => raw.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '');
    await render(<Harness onComplete={onComplete} normalize={onlyAllowed} />);

    await fireEvent.changeText(screen.getByDisplayValue(''), 'o0i1k7m2qp');

    expect(onComplete).toHaveBeenCalledWith('K7M2QP');
  });

  it('오류 문구를 보여 준다', async () => {
    await render(<CodeInput value="XPRD24" onChange={() => {}} error="만료된 코드예요." />);

    expect(screen.getByText('만료된 코드예요.')).toBeOnTheScreen();
  });
});
