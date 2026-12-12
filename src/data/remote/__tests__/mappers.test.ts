import type { ApiCouple, ApiMessage, ApiPet, ApiTodayTopic } from '../apiTypes';
import { ApiError } from '../errors';
import {
  ERASE_COLOR,
  fromApiPoints,
  toApiPoints,
  toApiPrefs,
  toCareError,
  toCouple,
  toDayStatus,
  toEnterCodeError,
  toMessage,
  toNotif,
  toPet,
  toSettings,
  toStroke,
  toTopic,
} from '../mappers';

const pet = (over: Partial<ApiPet> = {}): ApiPet => ({
  species: 'DALKONG',
  stage: 'BABY',
  name: '콩떡',
  level: 3,
  exp: 60,
  expPerLevel: 100,
  hunger: 35,
  affection: 62,
  hatchedAt: '2026-12-01T00:00:00Z',
  today: { feeds: 1, feedLimit: 3, pets: 5, petLimit: 5, xpEarned: 12, xpCap: 150 },
  ...over,
});

describe('toPet', () => {
  it('종·단계를 앱 값으로, 남은 돌보기 횟수를 계산한다', () => {
    const p = toPet(pet());
    expect(p).toMatchObject({
      species: 'dalcong',
      stage: 'baby',
      hatched: true,
      exp: 60,
      expToNext: 100,
      careLeft: { feed: 2, pat: 0 },
    });
  });

  it('알이면 부화 안 한 것으로 본다', () => {
    expect(toPet(pet({ stage: 'EGG', species: null, name: null })).hatched).toBe(false);
  });
});

describe('toCouple', () => {
  const api: ApiCouple = {
    id: 'c1',
    partner: { id: 'u2', name: '지연', displayName: '자기', profileImageUrl: null },
    nicknameForPartner: '자기',
    startedAt: null,
    photoUrl: null,
    streak: 2,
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

  it('돌보기 오류', () => {
    expect(toCareError(new ApiError(429, 'DAILY_LIMIT_REACHED', ''))).toBe('limit');
    expect(toCareError(new ApiError(400, 'PET_NOT_HATCHED', ''))).toBe('notHatched');
    expect(toCareError(new ApiError(500, 'INTERNAL_ERROR', ''))).toBeNull();
  });
});

describe('선 좌표', () => {
  it('평평한 좌표 ↔ [x, y, t]', () => {
    const api = toApiPoints([0.1, 0.2, 0.3, 0.4], 100);
    expect(api).toEqual([
      [0.1, 0.2, 100],
      [0.3, 0.4, 116],
    ]);
    expect(fromApiPoints(api)).toEqual([0.1, 0.2, 0.3, 0.4]);
  });

  it('지우개 선은 색 자리에 표시한다', () => {
    const s = toStroke(
      { id: 's', authorId: 'u1', color: ERASE_COLOR, width: 0.02, points: [[0, 0, 0]] },
      'u1',
    );
    expect(s).toMatchObject({ erase: true, author: 'me', points: [0, 0] });
  });
});

describe('toTopic', () => {
  const base: ApiTodayTopic = {
    localDate: '2026-12-12',
    title: '비 오는 날',
    deadlineAt: '2026-12-12T15:00:00Z',
    status: 'MINE_ONLY',
    myEntry: {
      submittedAt: '2026-12-12T01:00:00Z',
      drawing: {
        id: 'd',
        kind: 'TOPIC',
        authorId: 'u1',
        imageUrl: 'https://img/me.png',
        width: null,
        height: null,
        createdAt: '2026-12-12T01:00:00Z',
      },
    },
    partner: { submitted: true, submittedAt: '2026-12-12T02:00:00Z' },
    partnerDrawing: null,
  };

  it('상대 그림은 공개 전에는 null이다', () => {
    const t = toTopic(base);
    expect(t.mine?.image).toBe('https://img/me.png');
    expect(t.partner).not.toBeNull();
    expect(t.partner?.image).toBeNull();
    expect(t.revealed).toBe(false);
  });

  it('둘 다 제출하면 공개', () => {
    expect(toTopic({ ...base, status: 'BOTH' }).revealed).toBe(true);
  });

  it('상대가 안 냈으면 partner는 null', () => {
    expect(
      toTopic({ ...base, partner: { submitted: false, submittedAt: null } }).partner,
    ).toBeNull();
  });
});

describe('toDayStatus', () => {
  it('한 명만 그린 날은 누가 그렸는지로 나눈다', () => {
    expect(toDayStatus('ONE', true)).toBe('mine');
    expect(toDayStatus('ONE', false)).toBe('partner');
    expect(toDayStatus('BOTH', null)).toBe('both');
    expect(toDayStatus('NONE', null)).toBe('none');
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

  it('사진 메시지는 image에 사진 주소', () => {
    const msg = toMessage(m({ type: 'PHOTO', text: null, photoUrl: 'https://p' }), 'u1', null);
    expect(msg).toMatchObject({ kind: 'image', image: 'https://p' });
  });
});

describe('알림', () => {
  it('종류를 앱 알림 종류로 묶는다', () => {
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
    expect(n('TOPIC_REVEALED').kind).toBe('topic');
    expect(n('PARTNER_DRAWING').kind).toBe('drawingNow');
    expect(n('PARTNER_DELETED').kind).toBe('couple');
    expect(n('LOCKSCREEN_RECEIVED').kind).toBe('drawing');
  });

  it('설정을 서로 바꿔 준다', () => {
    const prefs = {
      drawing: true,
      chat: false,
      topic: true,
      partnerDrawing: false,
      pet: true,
      anniversary: true,
      coupleEvents: false,
    };
    const s = toSettings(prefs, '09:00');
    expect(s.enabled).toMatchObject({ drawingNow: false, couple: false, chat: false });
    expect(s.topicTime).toBe('09:00');
    expect(toApiPrefs({ drawingNow: true, couple: false })).toEqual({
      partnerDrawing: true,
      coupleEvents: false,
    });
  });
});
