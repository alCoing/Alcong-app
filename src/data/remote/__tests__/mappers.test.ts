import type { ApiCouple, ApiMessage } from '../apiTypes';
import { ApiError } from '../errors';
import { toApiPrefs, toCouple, toEnterCodeError, toMessage, toNotif, toSettings } from '../mappers';

describe('toCouple', () => {
  const api: ApiCouple = {
    id: 'c1',
    partner: { id: 'u2', name: '지연', displayName: '자기', profileImageUrl: null },
    nicknameForPartner: '자기',
    startedAt: null,
    photoUrl: null,
    timezone: 'Asia/Seoul',
    createdAt: '2026-12-01T00:00:00Z',
  };

  it('사귄 날짜가 없으면 커플 정보 입력 전이다', () => {
    expect(toCouple(api).setupDone).toBe(false);
    expect(toCouple({ ...api, startedAt: '2026-09-05' }).setupDone).toBe(true);
  });

  it('상대 이름은 프로필 이름, 애칭은 따로 둔다', () => {
    const c = toCouple(api);
    expect(c.partner.name).toBe('지연');
    expect(c.partnerNickname).toBe('자기');
  });
});

describe('오류 변환', () => {
  it('초대 코드 오류', () => {
    const e = (code: string) => new ApiError(400, code, '');
    expect(toEnterCodeError(e('CODE_NOT_FOUND'))).toBe('invalid');
    expect(toEnterCodeError(e('CODE_EXPIRED'))).toBe('expired');
    expect(toEnterCodeError(e('CODE_OWN'))).toBe('self');
    expect(toEnterCodeError(e('INVITE_LOCKED'))).toBe('locked');
    expect(toEnterCodeError(e('ALREADY_COUPLED'))).toBeNull();
  });
});

describe('toMessage', () => {
  const m = (over: Partial<ApiMessage> = {}): ApiMessage => ({
    id: 'm1',
    senderId: 'u1',
    type: 'TEXT',
    text: '안녕',
    photoUrl: null,
    drawing: null,
    sticker: null,
    createdAt: '2026-12-12T01:00:00Z',
    ...over,
  });

  it('내 메시지는 상대가 읽은 시각 이전이면 읽음', () => {
    const t = Date.parse('2026-12-12T01:00:00Z');
    expect(toMessage(m(), 'u1', t).readAt).toBe(t);
    expect(toMessage(m(), 'u1', t - 1).readAt).toBeNull();
    expect(toMessage(m(), 'u1', null).readAt).toBeNull();
  });

  it('상대 메시지에는 읽음 시각이 없다', () => {
    expect(toMessage(m({ senderId: 'u2' }), 'u1', Date.now()).readAt).toBeNull();
  });

  it('스티커 코드를 앱 id로 바꾼다', () => {
    const msg = toMessage(m({ type: 'STICKER', text: null, sticker: 'ATE_YET' }), 'u1', null);
    expect(msg).toMatchObject({ kind: 'sticker', sticker: 'meal' });
    expect(msg.text).toBeUndefined();
  });

  it('옛 그림 메시지는 그림 이미지로 보여 준다', () => {
    const msg = toMessage(
      m({ type: 'DRAWING', text: null, drawing: { id: 'd', imageUrl: 'https://d' } }),
      'u1',
      null,
    );
    expect(msg).toMatchObject({ kind: 'image', image: 'https://d' });
  });

  it('모르는 메시지 종류는 글로 본다', () => {
    expect(toMessage(m({ type: 'VIDEO' as never }), 'u1', null).kind).toBe('text');
  });

  it('사진 메시지는 image에 사진 주소', () => {
    const msg = toMessage(m({ type: 'PHOTO', text: null, photoUrl: 'https://p' }), 'u1', null);
    expect(msg).toMatchObject({ kind: 'image', image: 'https://p' });
  });
});

describe('알림', () => {
  const n = (type: string) =>
    toNotif({
      id: '1',
      type,
      title: '',
      body: '',
      deeplink: null,
      read: false,
      createdAt: '2026-12-12T00:00:00Z',
    });

  it('종류를 앱 알림 종류로 묶는다', () => {
    expect(n('CHAT_MESSAGE').kind).toBe('chat');
    expect(n('ANNIVERSARY').kind).toBe('anniversary');
    expect(n('PARTNER_DELETED').kind).toBe('couple');
    expect(n('DATE_STARTED').kind).toBe('dateStart');
    expect(n('DATE_SUMMARY_READY').kind).toBe('dateSummary');
    expect(n('JOURNAL_UPDATED').kind).toBe('notebook');
  });

  it('서버 딥링크를 앱 경로로 바꾼다', () => {
    const withLink = (type: string, deeplink: string | null) =>
      toNotif({
        id: '1',
        type,
        title: 't',
        body: 'b',
        deeplink,
        read: false,
        createdAt: '2026-01-01T00:00:00Z',
      });
    expect(withLink('DATE_SUMMARY_READY', 'alcong://date/d1').link).toBe('/date/d1');
    expect(withLink('DATE_SUMMARY_READY', null).link).toBe('');
    expect(withLink('JOURNAL_UPDATED', 'alcong://notebook/p1').link).toBe('/notebook?page=p1');
  });

  it('지워진 기능의 알림 종류는 일반 알림으로 본다', () => {
    expect(n('TOPIC_REVEALED').kind).toBe('couple');
    expect(n('PARTNER_DRAWING').kind).toBe('couple');
    expect(n('PET_HUNGRY').kind).toBe('couple');
    expect(n('SOMETHING_NEW').kind).toBe('couple');
    expect(n('PET_HUNGRY').link).toBe('/');
    expect(n('CHAT_MESSAGE').link).toBe('');
  });

  it('설정을 서로 바꿔 준다', () => {
    const s = toSettings({ chat: false, anniversary: true, coupleEvents: false });
    expect(s.enabled).toEqual({
      chat: false,
      anniversary: true,
      couple: false,
      dateStart: true,
      dateSummary: true,
      notebook: true,
    });
    expect(toApiPrefs({ chat: true, couple: false })).toEqual({
      chat: true,
      coupleEvents: false,
    });
  });
});
