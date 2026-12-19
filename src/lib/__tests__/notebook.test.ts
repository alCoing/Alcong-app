import {
  MAX_PAGE_PHOTOS,
  NOTE_MAX_LENGTH,
  moveItem,
  noteLength,
  normalizeNote,
  pageTitle,
  pickDefaultPhotos,
  resolvePagePhotos,
  toggleSelection,
} from '../notebook';
import { inMonth, monthRange, toYearMonth } from '../month';

const photo = (n: number) => ({ id: `p${n}`, uri: `u${n}`, takenAt: n * 1000 });

describe('월 범위', () => {
  it('그 달 0시부터 다음 달 0시 전까지', () => {
    const [from, to] = monthRange('202612');
    expect(from).toBe(new Date(2026, 11, 1).getTime());
    expect(to).toBe(new Date(2027, 0, 1).getTime());
  });

  it('연말·연초와 윤달 경계를 지킨다', () => {
    expect(inMonth(new Date(2026, 11, 31, 23, 59).getTime(), '202612')).toBe(true);
    expect(inMonth(new Date(2027, 0, 1).getTime(), '202612')).toBe(false);
    expect(toYearMonth(new Date(2028, 1, 29).getTime())).toBe('202802');
  });
});

describe('한마디 다듬기', () => {
  it('앞뒤 공백을 떼고, 비면 null', () => {
    expect(normalizeNote('  안녕  ')).toBe('안녕');
    expect(normalizeNote('   ')).toBeNull();
  });

  it('글자 수 제한에 맞춰 자른다 (이모지는 한 글자)', () => {
    const long = '가'.repeat(NOTE_MAX_LENGTH + 20);
    expect(noteLength(normalizeNote(long)!)).toBe(NOTE_MAX_LENGTH);
    const emoji = '😀'.repeat(NOTE_MAX_LENGTH + 1);
    expect(normalizeNote(emoji)).toBe('😀'.repeat(NOTE_MAX_LENGTH));
  });
});

describe('페이지 제목', () => {
  it('"12월 6일 일요일"', () => {
    expect(pageTitle(new Date(2026, 11, 6, 14).getTime())).toBe('12월 6일 일요일');
  });
});

describe('기본 사진 고르기', () => {
  it('최대 개수 이하면 촬영 순서대로 모두', () => {
    const picked = pickDefaultPhotos([photo(3), photo(1), photo(2)]);
    expect(picked.map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
  });

  it('넘치면 처음과 끝을 포함해 고르게 솎는다', () => {
    const many = Array.from({ length: 20 }, (_, i) => photo(i + 1));
    const picked = pickDefaultPhotos(many);
    expect(picked).toHaveLength(MAX_PAGE_PHOTOS);
    expect(picked[0].id).toBe('p1');
    expect(picked[picked.length - 1].id).toBe('p20');
    expect(new Set(picked.map((p) => p.id)).size).toBe(MAX_PAGE_PHOTOS);
  });

  it('빈 목록은 빈 배열', () => {
    expect(pickDefaultPhotos([])).toEqual([]);
  });
});

describe('사진 선택 규칙', () => {
  const available = [photo(1), photo(2), photo(3)];

  it('없는 사진·중복은 걸러내고 순서를 지킨다', () => {
    const out = resolvePagePhotos(available, ['p3', 'nope', 'p1', 'p3']);
    expect(out).toEqual([
      { id: 'p3', uri: 'u3' },
      { id: 'p1', uri: 'u1' },
    ]);
  });

  it('최대 개수를 넘기지 않는다', () => {
    expect(resolvePagePhotos(available, ['p1', 'p2', 'p3'], 2)).toHaveLength(2);
  });

  it('토글: 켜고 끄고, 가득 차면 더 못 고른다', () => {
    expect(toggleSelection([], 'a')).toEqual(['a']);
    expect(toggleSelection(['a', 'b'], 'a')).toEqual(['b']);
    expect(toggleSelection(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
  });

  it('순서 바꾸기: 범위를 벗어나면 그대로', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b'], 0, 5)).toEqual(['a', 'b']);
    expect(moveItem(['a', 'b'], -1, 0)).toEqual(['a', 'b']);
  });
});
