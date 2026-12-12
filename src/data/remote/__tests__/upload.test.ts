import { base64ToBytes, pngSize } from '../upload';

describe('base64ToBytes', () => {
  it('길이가 4의 배수가 아니어도 푼다', () => {
    expect(Array.from(base64ToBytes('TWE='))).toEqual([77, 97]);
    expect(Array.from(base64ToBytes('TQ=='))).toEqual([77]);
    expect(Array.from(base64ToBytes('TWFu'))).toEqual([77, 97, 110]);
  });
});

describe('pngSize', () => {
  it('PNG 머리글에서 가로·세로를 읽는다', () => {
    // 1×1 PNG
    const png =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    expect(pngSize(base64ToBytes(png))).toEqual({ width: 1, height: 1 });
  });

  it('PNG가 아니면 null', () => {
    expect(pngSize(new Uint8Array(40))).toBeNull();
  });
});
