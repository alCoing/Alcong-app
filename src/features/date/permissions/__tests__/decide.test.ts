import {
  choicesFor,
  classifyAccess,
  decideAfterRequest,
  decideStartStep,
  settingsPathHint,
} from '../decide';

const granted = (background: boolean) => ({ status: 'granted' as const, background });
const denied = { status: 'denied' as const, background: false };
const blocked = { status: 'blocked' as const, background: false };

describe('데이트 시작 전 다음 단계', () => {
  it('약관 동의가 없으면 권한이 다 있어도 약관부터', () => {
    expect(
      decideStartStep({ termsAgreed: false, access: granted(true), foregroundOnlyChosen: false }),
    ).toBe('terms');
  });

  it('항상 허용이면 안내를 건너뛴다', () => {
    expect(
      decideStartStep({ termsAgreed: true, access: granted(true), foregroundOnlyChosen: false }),
    ).toBe('ready');
  });

  it('권한이 없으면 안내 화면', () => {
    expect(
      decideStartStep({ termsAgreed: true, access: denied, foregroundOnlyChosen: false }),
    ).toBe('guide');
    expect(
      decideStartStep({ termsAgreed: true, access: blocked, foregroundOnlyChosen: true }),
    ).toBe('guide');
  });

  it('앱 사용 중에만이면 안내를 보이고, 그래도 쓰기로 했으면 건너뛴다', () => {
    expect(
      decideStartStep({ termsAgreed: true, access: granted(false), foregroundOnlyChosen: false }),
    ).toBe('guide');
    expect(
      decideStartStep({ termsAgreed: true, access: granted(false), foregroundOnlyChosen: true }),
    ).toBe('ready');
  });
});

describe('권한 요청 결과', () => {
  it('분류', () => {
    expect(classifyAccess(granted(true))).toBe('full');
    expect(classifyAccess(granted(false))).toBe('foreground');
    expect(classifyAccess(denied)).toBe('denied');
    expect(classifyAccess(blocked)).toBe('blocked');
  });

  it('다 허용되면 시작, 아니면 이유를 다시 안내', () => {
    expect(decideAfterRequest(granted(true))).toEqual({ kind: 'start' });
    expect(decideAfterRequest(granted(false))).toEqual({ kind: 'show', view: 'foreground' });
    expect(decideAfterRequest(denied)).toEqual({ kind: 'show', view: 'denied' });
    expect(decideAfterRequest(blocked)).toEqual({ kind: 'show', view: 'blocked' });
  });
});

describe('안내 화면 선택지', () => {
  it('앱 사용 중에만: 설정 이동 + 그래도 사용 중에만', () => {
    expect(choicesFor('foreground')).toEqual({
      retry: false,
      openSettings: true,
      foregroundOnly: true,
    });
  });

  it('다시 묻지 않기(영구 거부): 설정 이동만', () => {
    expect(choicesFor('blocked')).toEqual({
      retry: false,
      openSettings: true,
      foregroundOnly: false,
    });
  });

  it('거부(다시 물을 수 있음): 다시 요청, 설정·사용 중에만 선택지 없음', () => {
    expect(choicesFor('denied')).toEqual({
      retry: true,
      openSettings: false,
      foregroundOnly: false,
    });
  });
});

describe('설정 경로 문구', () => {
  it('플랫폼마다 메뉴 이름이 다르다', () => {
    expect(settingsPathHint('ios')).toContain('"항상"');
    expect(settingsPathHint('android')).toContain('"항상 허용"');
  });
});
