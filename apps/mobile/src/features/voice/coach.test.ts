import { cueFor, showCount } from './coach';

jest.mock('./clips', () => ({ CLIPS: { tr: {}, en: {} } }));

describe('cueFor', () => {
  it('ilk saniye faz adı, sonra ekrandaki her sayı', () => {
    expect([4, 3, 2, 1].map((l) => cueFor('inhale', l, 4))).toEqual(['inhale', 'n3', 'n2', 'n1']);
  });
  it('uzun fazda da her saniye sayı', () => {
    expect([6, 5, 4, 3, 2, 1].map((l) => cueFor('exhale', l, 6))).toEqual(['exhale', 'n5', 'n4', 'n3', 'n2', 'n1']);
  });
  it('ilk saniye sayı gösterilmez', () => {
    expect([4, 3, 0].map((l) => showCount(l, 4))).toEqual([true, true, false]);
  });
});
