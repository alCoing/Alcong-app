import { mockRepositories as repo } from '@/data/mock';
import { mockDevtools } from '@/data/mock/devtools';
import { mockRealtime } from '@/data/mock/realtime';
import { MINUTE } from '@/lib/clock';
import { photoClientId } from '@/features/date/photos/clientId';
import { uid } from '@/lib/id';

import { setupMockTest } from '../../../../test/mockTest';

setupMockTest();

const point = (lat: number, lng: number, at: number, accuracy: number | null = 8) => ({
  clientPointId: uid(),
  lat,
  lng,
  accuracy,
  speed: null,
  recordedAt: at,
});

describe('목업 데이트 기록', () => {
  it('시작은 멱등이다 (두 번 눌러도 세션 하나)', async () => {
    const a = await repo.date.start();
    const b = await repo.date.start();
    expect(b.id).toBe(a.id);
    expect(a).toMatchObject({ status: 'ACTIVE', startedBy: 'me', endedAt: null });
    expect((await repo.date.getActive())?.id).toBe(a.id);
  });

  it('상대가 먼저 시작했으면 그 세션에 합류한다', async () => {
    const events: string[] = [];
    const off = mockRealtime.subscribe('date.started', (e) => events.push(e.session.id));
    await mockDevtools.partner.startDate();
    const active = await repo.date.getActive();
    expect(active?.startedBy).toBe('partner');
    expect(events).toEqual([active?.id]);
    const joined = await repo.date.start();
    expect(joined.id).toBe(active?.id);
    off();
  });

  it('진행 중이 없으면 getActive는 null', async () => {
    expect(await repo.date.getActive()).toBeNull();
  });

  it('종료하면 거리·시간·머문 곳 요약이 계산되고 이벤트가 난다', async () => {
    const events: string[] = [];
    const off = mockRealtime.subscribe('date.summary', (e) => events.push(e.dateId));
    const s = await repo.date.start();
    const t0 = s.startedAt;
    const pts = [];
    // 같은 자리에서 30분 머문 뒤 약 1.1km 이동
    for (let m = 0; m <= 30; m += 2) pts.push(point(37.54, 127.04, t0 + m * MINUTE));
    for (let m = 31; m <= 45; m += 1)
      pts.push(point(37.54 + (m - 30) * 0.0007, 127.04, t0 + m * MINUTE));
    expect(await repo.date.uploadPoints(s.id, pts)).toEqual({ saved: pts.length });

    jest.setSystemTime(t0 + 50 * MINUTE);
    const ended = await repo.date.end(s.id);
    expect(ended.status).toBe('ENDED');
    expect(ended.summaryState).toBe('ready');
    expect(ended.summary?.durationSec).toBe(50 * 60);
    expect(ended.summary?.distanceM).toBeGreaterThan(1000);
    expect(ended.summary?.stayCount).toBe(1);
    expect(events).toEqual([s.id]);
    expect(await repo.date.getActive()).toBeNull();

    const detail = await repo.date.getDetail(s.id);
    expect(detail.stays).toHaveLength(1);
    expect(detail.stays[0].placeName).toEqual(expect.any(String));
    off();
  });

  it('같은 포인트를 다시 올려도 한 번만 저장한다', async () => {
    const s = await repo.date.start();
    const batch = [point(37.5, 127, s.startedAt + 1000), point(37.5001, 127, s.startedAt + 2000)];
    expect(await repo.date.uploadPoints(s.id, batch)).toEqual({ saved: 2 });
    expect(await repo.date.uploadPoints(s.id, batch)).toEqual({ saved: 0 });
    expect((await repo.date.getDetail(s.id)).tracks).toHaveLength(2);
  });

  it('정확도가 나쁜 포인트와 시작 전 포인트는 거른다', async () => {
    const s = await repo.date.start();
    const out = await repo.date.uploadPoints(s.id, [
      point(37.5, 127, s.startedAt + 1000, 200),
      point(37.5, 127, s.startedAt - 1000),
      point(37.5, 127, s.startedAt + 2000, null),
    ]);
    expect(out.saved).toBe(1);
  });

  it('끝난 데이트에는 포인트를 올릴 수 없다', async () => {
    const s = await repo.date.start();
    await repo.date.end(s.id);
    await expect(
      repo.date.uploadPoints(s.id, [point(37.5, 127, s.startedAt)]),
    ).rejects.toMatchObject({
      code: 'conflict',
    });
  });

  it('종료를 두 번 해도 그대로 돌려준다', async () => {
    const s = await repo.date.start();
    const a = await repo.date.end(s.id);
    const b = await repo.date.end(s.id);
    expect(b.endedAt).toBe(a.endedAt);
  });

  it('상대가 끝내면 이벤트가 나고 진행 중이 사라진다', async () => {
    const ended: string[] = [];
    const off = mockRealtime.subscribe('date.ended', (e) => ended.push(e.session.status));
    await repo.date.start();
    await mockDevtools.partner.endDate();
    expect(ended).toEqual(['ENDED']);
    expect(await repo.date.getActive()).toBeNull();
    off();
  });

  it('사진: 위치가 없으면 경로로 추정하고, 같은 clientId는 한 번만, 시간 밖은 거절', async () => {
    const s = await repo.date.start();
    await repo.date.uploadPoints(s.id, [point(37.5, 127, s.startedAt + 5 * MINUTE)]);
    const input = {
      uri: 'file:///a.jpg',
      takenAt: s.startedAt + 6 * MINUTE,
      lat: null,
      lng: null,
      clientId: 'asset-1',
    };
    const [photo] = await repo.date.addPhotos(s.id, [input]);
    expect(photo).toMatchObject({ lat: 37.5, lng: 127, locationEstimated: true });
    const [again] = await repo.date.addPhotos(s.id, [input]);
    expect(again.id).toBe(photo.id);
    expect(await repo.date.getPhotos(s.id)).toHaveLength(1);

    await expect(
      repo.date.addPhotos(s.id, [
        { ...input, clientId: 'late', takenAt: s.startedAt + 5 * 60 * MINUTE },
      ]),
    ).rejects.toMatchObject({ code: 'conflict' });
    expect(await repo.date.getPhotos(s.id)).toHaveLength(1);
  });

  it('사진: 앱이 추정한 위치는 추정으로 표시되고, 사진 앱 ID로 만든 clientId는 두 번 올려도 한 번만 등록', async () => {
    const s = await repo.date.start();
    const input = {
      uri: 'file:///b.jpg',
      takenAt: s.startedAt + MINUTE,
      lat: 37.1,
      lng: 127.1,
      locationEstimated: true,
      clientId: photoClientId('ph-asset-9'),
    };
    const [first] = await repo.date.addPhotos(s.id, [input]);
    expect(first).toMatchObject({ lat: 37.1, locationEstimated: true });
    await repo.date.addPhotos(s.id, [{ ...input, uri: 'file:///b-again.jpg' }]);
    expect(await repo.date.getPhotos(s.id)).toHaveLength(1);
  });

  it('샘플 데이터: 월별 목록과 최근 목록, 삭제', async () => {
    await mockDevtools.startSample();
    const recent = await repo.date.listRecent(10);
    expect(recent.length).toBeGreaterThanOrEqual(5);
    expect(recent[0].startedAt).toBeGreaterThan(recent[1].startedAt);
    expect(recent.every((d) => d.placeNames.length > 0 && d.distanceM > 0)).toBe(true);

    const d = new Date(recent[0].startedAt);
    const ym = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
    const month = await repo.date.listMonth(ym);
    expect(month.map((m) => m.id)).toContain(recent[0].id);
    expect(await repo.date.listMonth('199901')).toEqual([]);

    const detail = await repo.date.getDetail(recent[0].id);
    expect(detail.session.summary?.simplifiedPath.length).toBeGreaterThan(1);
    expect(detail.stays.length).toBeGreaterThan(0);

    await repo.date.remove(recent[0].id);
    await expect(repo.date.getDetail(recent[0].id)).rejects.toMatchObject({ code: 'notFound' });
  });
});
