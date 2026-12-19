import type { PagePlacement } from '@/types';

import { planDecorationSave } from '../hooks/useNotebook';

const place = (id: string, kind: 'sticker' | 'drawing', refId: string): PagePlacement => ({
  id,
  kind,
  refId,
  x: 0.5,
  y: 0.5,
  rotation: 0,
  scale: 1,
  z: 0,
});

const att = (id: string) => ({
  id,
  kind: 'drawing' as const,
  uri: 'u',
  aspect: 1,
  author: 'me' as const,
  createdAt: 0,
});

describe('planDecorationSave', () => {
  it('배치에 쓰는 새 그림만 올린다', () => {
    const plan = planDecorationSave(
      { attachments: [] },
      [place('p1', 'drawing', 'local-a'), place('p2', 'sticker', 'heart')],
      { 'local-a': { uri: 'a', aspect: 1 }, 'local-b': { uri: 'b', aspect: 2 } },
    );
    expect(plan.upload.map(([id]) => id)).toEqual(['local-a']);
    expect(plan.remove).toEqual([]);
  });

  it('배치에서 빠진 기존 첨부는 지운다', () => {
    const plan = planDecorationSave(
      { attachments: [att('x'), att('y')] },
      [place('p1', 'drawing', 'y')],
      {},
    );
    expect(plan.remove).toEqual(['x']);
    expect(plan.upload).toEqual([]);
  });
});
