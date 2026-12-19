import { deeplinkToPath, NOTIF_TYPE_TO_KIND } from '../mapping';

describe('서버 알림 종류 표', () => {
  it('새 종류를 앱 종류로 잇는다', () => {
    expect(NOTIF_TYPE_TO_KIND.DATE_STARTED).toBe('dateStart');
    expect(NOTIF_TYPE_TO_KIND.DATE_SUMMARY_READY).toBe('dateSummary');
    expect(NOTIF_TYPE_TO_KIND.JOURNAL_UPDATED).toBe('notebook');
  });

  it('옛 주제·펫·그림 종류는 표에 없다', () => {
    expect(NOTIF_TYPE_TO_KIND.PET_HUNGRY).toBeUndefined();
    expect(NOTIF_TYPE_TO_KIND.TOPIC_ARRIVED).toBeUndefined();
    expect(NOTIF_TYPE_TO_KIND.DRAWING_RECEIVED).toBeUndefined();
  });
});

describe('딥링크 → 앱 경로', () => {
  it('데이트와 수첩 주소를 바꾼다', () => {
    expect(deeplinkToPath('alcong://date/abc-1')).toBe('/date/abc-1');
    expect(deeplinkToPath('alcong://date/active')).toBe('/date/active');
    expect(deeplinkToPath('alcong://notebook/p_2')).toBe('/notebook?page=p_2');
    expect(deeplinkToPath('alcong://notebook')).toBe('/notebook');
    expect(deeplinkToPath('alcong://chat')).toBe('/chat');
  });

  it('모르는 모양이나 빈 값은 null', () => {
    expect(deeplinkToPath('alcong://pet')).toBeNull();
    expect(deeplinkToPath('alcong://date/a/b')).toBeNull();
    expect(deeplinkToPath('')).toBeNull();
    expect(deeplinkToPath(null)).toBeNull();
  });
});
