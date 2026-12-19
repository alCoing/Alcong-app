import { dateCardState } from '../dateCard';

describe('홈 데이트 카드 상태', () => {
  it('진행 중인 데이트가 없으면 시작 버튼', () => {
    expect(dateCardState(null, null)).toBe('idle');
    expect(dateCardState(undefined, 'x')).toBe('idle');
  });

  it('내가 시작했으면 내 진행', () => {
    expect(dateCardState({ id: 'a', startedBy: 'me' }, 'a')).toBe('mine');
    expect(dateCardState({ id: 'a', startedBy: 'me' }, null)).toBe('mine');
  });

  it('상대가 시작했고 합류 전이면 합류하기', () => {
    expect(dateCardState({ id: 'a', startedBy: 'partner' }, null)).toBe('partner');
    expect(dateCardState({ id: 'a', startedBy: 'partner' }, 'other')).toBe('partner');
  });

  it('상대가 시작했어도 합류했으면 내 진행', () => {
    expect(dateCardState({ id: 'a', startedBy: 'partner' }, 'a')).toBe('mine');
  });
});
