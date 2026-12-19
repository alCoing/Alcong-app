import { mockRepositories as repo } from '@/data/mock';
import { mockDevtools } from '@/data/mock/devtools';
import { mockRealtime } from '@/data/mock/realtime';
import { MINUTE } from '@/lib/clock';
import { MAX_PAGE_PHOTOS, NOTE_MAX_LENGTH } from '@/lib/notebook';
import { toYearMonth } from '@/lib/month';
import { photoClientId } from '@/features/date/photos/clientId';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

/** 데이트를 시작해 사진 몇 장과 함께 끝낸다 */
async function finishDate(photoCount = 2) {
  const s = await repo.date.start();
  const t0 = s.startedAt;
  await repo.date.uploadPoints(s.id, [
    { clientPointId: 'a', lat: 37.5, lng: 127, accuracy: 8, speed: null, recordedAt: t0 + MINUTE },
  ]);
  const photos = Array.from({ length: photoCount }, (_, i) => ({
    uri: `file://photo${i}.jpg`,
    takenAt: t0 + (i + 1) * MINUTE,
    lat: null,
    lng: null,
    clientId: photoClientId(`asset-${i}`),
  }));
  if (photos.length) await repo.date.addPhotos(s.id, photos);
  await repo.date.end(s.id);
  return s;
}

describe('목업 수첩', () => {
  it('데이트를 끝내면 자동으로 초안 페이지가 생기고 이벤트가 난다', async () => {
    const events: (string | undefined)[] = [];
    const off = mockRealtime.subscribe('notebook.updated', (e) => events.push(e.pageId));
    const s = await finishDate(3);
    const month = await repo.notebook.getMonth(toYearMonth(s.startedAt));
    expect(month.pages).toHaveLength(1);
    const page = month.pages[0];
    expect(page).toMatchObject({ dateSessionId: s.id, draft: true });
    expect(page.photos).toHaveLength(3);
    expect(page.notes).toEqual({ me: null, partner: null });
    expect(events).toEqual([page.id]);
    expect(month).toMatchObject({ dateCount: 1, photoCount: 3 });
    off();
  });

  it('초안은 한 번만 만든다 (멱등)', async () => {
    const s = await finishDate();
    const a = await repo.notebook.ensureDraftFromDate(s.id);
    const b = await repo.notebook.ensureDraftFromDate(s.id);
    expect(b.id).toBe(a.id);
    expect(await repo.notebook.listMonths()).toEqual([toYearMonth(s.startedAt)]);
  });

  it('진행 중이거나 없는 데이트로는 초안을 못 만든다', async () => {
    const s = await repo.date.start();
    await expect(repo.notebook.ensureDraftFromDate(s.id)).rejects.toMatchObject({
      code: 'conflict',
    });
    await expect(repo.notebook.ensureDraftFromDate('nope')).rejects.toMatchObject({
      code: 'notFound',
    });
  });

  it('내 한마디를 저장하면 초안이 풀리고, 비우면 지워지고, 글자 수 제한을 넘으면 잘린다', async () => {
    const s = await finishDate();
    const page = await repo.notebook.ensureDraftFromDate(s.id);
    const saved = await repo.notebook.saveNote(page.id, '  오늘 좋았어  ');
    expect(saved.notes.me).toBe('오늘 좋았어');
    expect(saved.draft).toBe(false);
    const long = await repo.notebook.saveNote(page.id, 'ㅋ'.repeat(NOTE_MAX_LENGTH + 5));
    expect([...(long.notes.me ?? '')]).toHaveLength(NOTE_MAX_LENGTH);
    const cleared = await repo.notebook.saveNote(page.id, '   ');
    expect(cleared.notes.me).toBeNull();
  });

  it('상대가 남긴 한마디가 내 화면(조회)에도 보이고 이벤트가 난다', async () => {
    const s = await finishDate();
    const page = await repo.notebook.ensureDraftFromDate(s.id);
    const events: (string | undefined)[] = [];
    const off = mockRealtime.subscribe('notebook.updated', (e) => events.push(e.pageId));
    await mockDevtools.partner.writeNote();
    const after = await repo.notebook.getPage(page.id);
    expect(after.notes.partner).toBeTruthy();
    expect(after.notes.me).toBeNull();
    expect(after.draft).toBe(false);
    expect(events).toEqual([page.id]);
    off();
  });

  it('상대가 데이트를 끝내도 초안이 생긴다', async () => {
    await mockDevtools.partner.startDate();
    await mockDevtools.partner.endDate();
    const months = await repo.notebook.listMonths();
    expect(months).toHaveLength(1);
    const month = await repo.notebook.getMonth(months[0]);
    expect(month.pages[0].draft).toBe(true);
  });

  it('사진 배치: 그 데이트 사진만, 순서와 최대 개수를 지킨다', async () => {
    const s = await finishDate(8);
    const page = await repo.notebook.ensureDraftFromDate(s.id);
    expect(page.photos).toHaveLength(MAX_PAGE_PHOTOS);
    const all = (await repo.date.getPhotos(s.id)).map((p) => p.id);
    const out = await repo.notebook.savePagePhotos(page.id, [all[3], 'nope', all[1], all[3]]);
    expect(out.photos.map((p) => p.id)).toEqual([all[3], all[1]]);
    const capped = await repo.notebook.savePagePhotos(page.id, all);
    expect(capped.photos).toHaveLength(MAX_PAGE_PHOTOS);
  });

  it('데이트를 지우면 페이지도 사라진다', async () => {
    const s = await finishDate();
    await repo.notebook.ensureDraftFromDate(s.id);
    await repo.date.remove(s.id);
    expect(await repo.notebook.listMonths()).toEqual([]);
  });

  it('샘플로 시작하면 샘플 데이트마다 페이지가 있고 일부는 한마디가 있다', async () => {
    await mockDevtools.startSample();
    const months = await repo.notebook.listMonths();
    const all = (await Promise.all(months.map((m) => repo.notebook.getMonth(m)))).flatMap(
      (m) => m.pages,
    );
    expect(all).toHaveLength(7);
    expect(all.some((p) => p.draft)).toBe(true);
    expect(all.some((p) => p.notes.me && p.notes.partner)).toBe(true);
    // 월별 목록은 오래된 날짜가 먼저
    const month = await repo.notebook.getMonth(months[0]);
    const dates = month.pages.map((p) => p.date);
    expect([...dates].sort()).toEqual(dates);
  });

  it('빈 달도 표지를 돌려준다', async () => {
    const month = await repo.notebook.getMonth('202601');
    expect(month).toMatchObject({
      coverTitle: '1월 우리들의 만남',
      dateCount: 0,
      photoCount: 0,
      pages: [],
    });
  });

  it('없는 페이지는 notFound', async () => {
    await expect(repo.notebook.getPage('nope')).rejects.toMatchObject({ code: 'notFound' });
  });
});

describe('목업 수첩 꾸미기', () => {
  const heart = (id: string, z: number) => ({
    id,
    kind: 'sticker' as const,
    refId: 'heart',
    x: 0.3,
    y: 0.4,
    rotation: 0.5,
    scale: 1.2,
    z,
  });

  async function newPage() {
    const s = await finishDate();
    return repo.notebook.ensureDraftFromDate(s.id);
  }

  it('배치를 저장하면 다시 읽어도 그대로이고 초안이 풀린다', async () => {
    const page = await newPage();
    const saved = await repo.notebook.savePlacements(page.id, [heart('a', 0), heart('b', 1)]);
    expect(saved.draft).toBe(false);
    const again = await repo.notebook.getPage(page.id);
    expect(again.placements).toEqual(saved.placements);
    expect(again.placements.map((p) => p.id)).toEqual(['a', 'b']);
    expect(again.placements[0]).toMatchObject({ x: 0.3, y: 0.4, rotation: 0.5, scale: 1.2 });
  });

  it('월 목록에서도 꾸밈이 보인다 (상대 화면과 같은 데이터)', async () => {
    const page = await newPage();
    await repo.notebook.savePlacements(page.id, [heart('a', 0)]);
    const month = await repo.notebook.getMonth(page.month);
    expect(month.pages[0].placements).toHaveLength(1);
  });

  it('모르는 스티커·없는 첨부는 버리고 값은 한계 안으로 맞춘다', async () => {
    const page = await newPage();
    const saved = await repo.notebook.savePlacements(page.id, [
      { ...heart('a', 0), x: 3, scale: 99 },
      { ...heart('b', 1), refId: 'unknown-sticker' },
      { ...heart('c', 2), kind: 'drawing', refId: 'no-such-attachment' },
    ]);
    expect(saved.placements).toHaveLength(1);
    expect(saved.placements[0]).toMatchObject({ id: 'a', x: 1, scale: 3 });
  });

  it('손그림 첨부를 올리고 배치하고, 첨부를 지우면 배치도 사라진다', async () => {
    const page = await newPage();
    const att = await repo.notebook.addAttachment(page.id, {
      kind: 'drawing',
      uri: 'data:image/png;base64,AAAA',
      aspect: 1.1,
    });
    expect(att).toMatchObject({ kind: 'drawing', author: 'me', aspect: 1.1 });
    const saved = await repo.notebook.savePlacements(page.id, [
      heart('a', 0),
      { ...heart('d', 1), kind: 'drawing', refId: att.id },
    ]);
    expect(saved.attachments).toHaveLength(1);
    expect(saved.placements.map((p) => p.id)).toEqual(['a', 'd']);
    const after = await repo.notebook.removeAttachment(page.id, att.id);
    expect(after.attachments).toHaveLength(0);
    expect(after.placements.map((p) => p.id)).toEqual(['a']);
  });

  it('올바르지 않은 그림 비율은 거부한다', async () => {
    const page = await newPage();
    await expect(
      repo.notebook.addAttachment(page.id, { kind: 'drawing', uri: 'x', aspect: 0 }),
    ).rejects.toMatchObject({ code: 'conflict' });
  });

  it('상대가 스티커를 붙이면 내 화면에도 보이고 이벤트가 난다', async () => {
    const page = await newPage();
    const events: (string | undefined)[] = [];
    const off = mockRealtime.subscribe('notebook.updated', (e) => events.push(e.pageId));
    await mockDevtools.partner.addSticker();
    expect((await repo.notebook.getPage(page.id)).placements).toHaveLength(1);
    expect(events).toEqual([page.id]);
    off();
  });
});
