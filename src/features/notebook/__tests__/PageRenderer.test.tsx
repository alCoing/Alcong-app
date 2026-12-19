import { render, screen } from '@testing-library/react-native';

import type { NotebookPage } from '@/types';

import { PageRenderer, placesLine } from '../components/PageRenderer';

const page = (over: Partial<NotebookPage> = {}): NotebookPage => ({
  id: 'p1',
  dateSessionId: 'd1',
  date: '2026-12-06',
  month: '202612',
  title: '12월 6일 일요일',
  photos: [{ id: 'a', uri: 'file://a.jpg' }],
  places: ['성수동 카페거리', '서울숲'],
  notes: { me: '좋았어', partner: null },
  attachments: [],
  placements: [],
  draft: false,
  updatedAt: 0,
  ...over,
});

// 마스코트가 쓰는 reanimated는 이 환경에서 초기화에 실패해서 그림만 가짜로 바꾼다 (여기서는 한 장도 안 그림)
jest.mock('@/components/mascot/Mascot', () => ({ Mascot: () => null }));

describe('PageRenderer', () => {
  it('제목, 머문 곳, 두 사람의 한마디를 보여 준다', async () => {
    await render(<PageRenderer page={page()} width={360} partnerName="민지" />);
    expect(screen.getByText('12월 6일 일요일')).toBeOnTheScreen();
    expect(screen.getByText('성수동 카페거리 → 서울숲')).toBeOnTheScreen();
    expect(screen.getByText('좋았어')).toBeOnTheScreen();
    expect(screen.getByText('민지')).toBeOnTheScreen();
    expect(screen.getByText('아직 한마디가 없어요')).toBeOnTheScreen();
    expect(screen.queryByText('초안')).not.toBeOnTheScreen();
  });

  it('초안이면 배지가 보이고, 사진이 없으면 안내가 보인다', async () => {
    await render(
      <PageRenderer
        page={page({ draft: true, photos: [], places: [] })}
        width={360}
        partnerName="민지"
      />,
    );
    expect(screen.getByText('초안')).toBeOnTheScreen();
    expect(screen.getByText('고른 사진이 없어요')).toBeOnTheScreen();
    expect(screen.getByText('머문 곳이 아직 없어요')).toBeOnTheScreen();
  });

  it('저장된 스티커 꾸밈을 그린다', async () => {
    await render(
      <PageRenderer
        page={page({
          placements: [
            {
              id: 's',
              kind: 'sticker',
              refId: 'heart',
              x: 0.5,
              y: 0.5,
              rotation: 0,
              scale: 1,
              z: 0,
            },
          ],
        })}
        width={360}
        partnerName="민지"
      />,
    );
    expect(screen.getByLabelText('하트')).toBeOnTheScreen();
  });

  it('내 한마디를 누를 수 있으면 안내 문구가 바뀐다', async () => {
    const onPress = jest.fn();
    await render(
      <PageRenderer
        page={page({ notes: { me: null, partner: null } })}
        width={360}
        partnerName="민지"
        onPressMyNote={onPress}
      />,
    );
    expect(screen.getByText('눌러서 한마디 남기기')).toBeOnTheScreen();
  });
});

describe('placesLine', () => {
  it('화살표로 잇고, 많으면 "외 N곳"', () => {
    expect(placesLine(['가', '나'])).toBe('가 → 나');
    expect(placesLine(['가', '나', '다', '라', '마', '바'])).toBe('가 → 나 → 다 → 라 외 2곳');
    expect(placesLine([])).toBe('');
  });
});
