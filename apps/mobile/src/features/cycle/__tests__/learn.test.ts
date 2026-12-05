import { learnedRangeHalf, predictNext } from '../predict';

describe('learnedRangeHalf', () => {
  it('3 döngüden az kayıtta kural tablosu kullanılır', () => {
    expect(learnedRangeHalf([33, 34], 'irregular')).toBeNull();
  });
  it('tutarlı düzensiz kayıtlarda aralık daralır', () => {
    expect(learnedRangeHalf([33, 33, 34, 33], 'irregular')).toBe(1);
  });
  it('düzensizde aralık başlangıç değerini aşmaz', () => {
    expect(learnedRangeHalf([25, 40, 28, 45], 'irregular')).toBe(3);
  });
  it('düzenli ama değişken kayıtta aralık açılır', () => {
    expect(learnedRangeHalf([24, 32, 26, 34], 'regular')).toBe(5);
  });
  it('predictNext öğrenilen aralığı kullanır', () => {
    const p = predictNext({ lastPeriodStart: '2026-11-12', cycleLength: 33, periodLength: 5, regularity: 'irregular', rangeHalf: 1 }, new Date(2026, 11, 5));
    expect(p.kind).toBe('range');
    if (p.kind !== 'none') expect(p.nextPeriodTo.getDate() - p.nextPeriodFrom.getDate()).toBe(2);
  });
});
