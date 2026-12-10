import { learnedRangeHalf, predictNext } from '../predict';

describe('learnedRangeHalf', () => {
  it('madde 5: 3 döngüden az kayıtta tek tarih yerine en az ±3 günlük aralık', () => {
    expect(learnedRangeHalf([], 'regular')).toBeNull();
    expect(learnedRangeHalf([33, 34], 'irregular')).toBe(3);
    expect(learnedRangeHalf([28], 'regular')).toBe(3);
    // 21 + 35: değişken → aralık genişler (±7)
    expect(learnedRangeHalf([21, 35], 'regular')).toBe(7);
  });
  it('tutarlı düzensiz kayıtlarda aralık daralır', () => {
    expect(learnedRangeHalf([33, 33, 34, 33], 'irregular')).toBe(1);
  });
  it('madde 5: değişken döngülerde aralık genişler (en çok ±7)', () => {
    expect(learnedRangeHalf([25, 40, 28, 45], 'irregular')).toBe(7);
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

import { cycleRegularity } from '../predict';
describe('cycleRegularity (madde 5)', () => {
  it('21 + 35 günlük iki döngü değişken; normal aralıkta değil', () => {
    expect(cycleRegularity([21, 35])).toBe('variable');
  });
  it('tek normal döngüde yeterli veri yok, iki benzer normal döngü düzenli', () => {
    expect(cycleRegularity([28])).toBe('insufficient');
    expect(cycleRegularity([28, 30])).toBe('regular');
    expect(cycleRegularity([19])).toBe('variable');
  });
});
