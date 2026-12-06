import type { Pet, TodayTopic } from '@/types';

import { careCounter, levelLabel, petSpeech } from '../display';

const pet: Pet = {
  name: '콩떡',
  hatched: true,
  species: 'alcong',
  stage: 'baby',
  hunger: 20,
  affection: 50,
  level: 3,
  exp: 10,
  expToNext: 100,
  careLeft: { feed: 2, pat: 5 },
};

const today = (patch: Partial<TodayTopic['topic']> = {}): TodayTopic => ({
  topic: {
    date: '2026-11-25',
    title: '내 책상 위',
    deadline: 0,
    mine: null,
    partner: null,
    revealed: false,
    ...patch,
  },
  streak: 5,
  week: [],
});

describe('펫 표시', () => {
  it('레벨과 단계를 붙여 보여 준다', () => {
    expect(levelLabel(pet)).toBe('Lv.3 아기');
    expect(levelLabel({ level: 6, stage: 'adult' })).toBe('Lv.6 어른');
  });

  it('오늘 한 돌보기 횟수를 센다', () => {
    expect(careCounter(pet, 'feed')).toBe('1/3');
    expect(careCounter(pet, 'pat')).toBe('0/5');
  });

  it('배고프면 밥을 달라고 한다', () => {
    expect(petSpeech({ ...pet, hunger: 85 }, today())).toBe('배고파요… 밥 주세요!');
  });

  it('주제 진행에 따라 말이 바뀐다', () => {
    expect(petSpeech(pet, today())).toBe("오늘은 '내 책상 위' 그려줘!");
    expect(petSpeech(pet, today({ mine: { image: 'x', submittedAt: 1 } }))).toBe(
      '상대 그림이 기다려져요!',
    );
    expect(petSpeech(pet, today({ revealed: true }))).toBe('오늘 그림 정말 멋져요!');
    expect(petSpeech(pet, null)).toBe('오늘도 같이 놀자!');
  });
});
