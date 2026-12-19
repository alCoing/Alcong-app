import { PAGE_REGIONS, photoSlots, regionToPixels } from '../pageLayout';

describe('photoSlots', () => {
  it('사진이 없으면 빈 배열', () => {
    expect(photoSlots(0)).toEqual([]);
  });

  it('1~6장 모두 개수만큼 자리를 주고, 영역 안에 들어간다', () => {
    for (let n = 1; n <= 6; n += 1) {
      const slots = photoSlots(n);
      expect(slots).toHaveLength(n);
      for (const s of slots) {
        expect(s.cx - s.w / 2).toBeGreaterThanOrEqual(-1e-9);
        expect(s.cx + s.w / 2).toBeLessThanOrEqual(1 + 1e-9);
        expect(s.cy - s.h / 2).toBeGreaterThanOrEqual(-1e-9);
        expect(s.cy + s.h / 2).toBeLessThanOrEqual(1 + 1e-9);
      }
    }
  });

  it('서로 겹치지 않는다 (기울기 제외)', () => {
    for (let n = 2; n <= 6; n += 1) {
      const slots = photoSlots(n);
      for (let i = 0; i < slots.length; i += 1) {
        for (let j = i + 1; j < slots.length; j += 1) {
          const a = slots[i];
          const b = slots[j];
          const overlapX = Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 - 1e-9;
          const overlapY = Math.abs(a.cy - b.cy) < (a.h + b.h) / 2 - 1e-9;
          expect(overlapX && overlapY).toBe(false);
        }
      }
    }
  });

  it('폴라로이드 비율(세로가 가로의 1.18배)을 픽셀 기준으로 지킨다', () => {
    const aspect = 1.4;
    const [s] = photoSlots(3, aspect);
    expect((s.h * 1) / (s.w / aspect)).toBeCloseTo(1.18, 5);
  });

  it('줄이 덜 찬 마지막 줄은 가운데 정렬', () => {
    const slots = photoSlots(3);
    expect(slots[2].cx).toBeCloseTo(0.5, 5);
  });

  it('같은 입력에는 같은 기울기', () => {
    expect(photoSlots(4).map((s) => s.rotation)).toEqual(photoSlots(4).map((s) => s.rotation));
  });

  it('6장보다 많이 넘겨도 6장까지만', () => {
    expect(photoSlots(9)).toHaveLength(6);
  });
});

describe('regionToPixels', () => {
  it('페이지 폭에 맞춰 픽셀로 바꾼다', () => {
    const r = regionToPixels(PAGE_REGIONS.title, 400);
    expect(r.x).toBeCloseTo(44);
    expect(r.w).toBeCloseTo(328);
  });
});
