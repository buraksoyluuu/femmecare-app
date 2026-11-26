import { cueFor } from './coach';

jest.mock('./clips', () => ({ CLIPS: { tr: {}, en: {} } }));

describe('cueFor', () => {
  it('faz başında komut, sonra yalnızca son 3 saniye', () => {
    const seq = [6, 5, 4, 3, 2, 1].map((l) => cueFor('exhale', l, 6));
    expect(seq).toEqual(['exhale', null, null, 'n3', 'n2', 'n1']);
  });
  it('komut bitmeden saymaz (4 sn faz)', () => {
    expect([4, 3, 2, 1].map((l) => cueFor('inhale', l, 4))).toEqual(['inhale', null, 'n2', 'n1']);
  });
  it('kısa fazda sadece komut', () => {
    expect([2, 1].map((l) => cueFor('hold', l, 2))).toEqual(['hold', null]);
  });
});
