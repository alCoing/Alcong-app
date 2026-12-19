import { canScanLibrary, decideAfterPhotoRequest, toPhotoAccess } from '../access';

const base = { status: 'granted', granted: true, canAskAgain: true };

describe('사진 권한 상태', () => {
  it('허용은 full, iOS "선택한 사진만"은 limited', () => {
    expect(toPhotoAccess({ ...base, accessPrivileges: 'all' })).toBe('full');
    expect(toPhotoAccess({ ...base })).toBe('full');
    expect(toPhotoAccess({ ...base, accessPrivileges: 'limited' })).toBe('limited');
  });

  it('아직 안 물어봤으면 undetermined, 거부는 다시 물을 수 있는지로 나눈다', () => {
    expect(toPhotoAccess({ status: 'undetermined', granted: false, canAskAgain: true })).toBe(
      'undetermined',
    );
    expect(toPhotoAccess({ status: 'denied', granted: false, canAskAgain: true })).toBe('denied');
    expect(toPhotoAccess({ status: 'denied', granted: false, canAskAgain: false })).toBe('blocked');
  });

  it('요청 직후 다음 행동', () => {
    expect(decideAfterPhotoRequest('full')).toEqual({ kind: 'done' });
    expect(decideAfterPhotoRequest('limited')).toEqual({ kind: 'show', view: 'limited' });
    expect(decideAfterPhotoRequest('denied')).toEqual({ kind: 'show', view: 'denied' });
    expect(decideAfterPhotoRequest('blocked')).toEqual({ kind: 'show', view: 'blocked' });
  });

  it('limited도 사진을 읽을 수는 있다', () => {
    expect(canScanLibrary('limited')).toBe(true);
    expect(canScanLibrary('denied')).toBe(false);
  });
});
