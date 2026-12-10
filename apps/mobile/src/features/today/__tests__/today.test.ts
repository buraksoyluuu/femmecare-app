import { ALL_ITEMS } from '@/features/log/catalog';
import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';

import { heroFor, QUICK_ITEMS, STORY_TOPICS } from '../model';

const profile = { cycleLength: 28, periodLength: 5, regularity: 'regular' as const };
const P = (start: string, end: string) => ({ start, end });

describe('Bugün kahraman kartı', () => {
  it('kayıt yoksa noData', () => {
    expect(heroFor({ mode: 'cycle', periods: [], profile, pregnancyLmp: null, today: new Date(2026, 8, 18) })).toEqual({ kind: 'noData' });
  });

  it('Figma örneği gibi: luteal faz, 5 gün kaldı, 23 Eylül', () => {
    // 1 Eylül başlangıç, 28 gün → 29 Eylül; Figma örneği 23 Eylül için başlangıç 26 Ağustos
    const h = heroFor({ mode: 'cycle', periods: [P('2026-08-26', '2026-08-30')], profile, pregnancyLmp: null, today: new Date(2026, 8, 18) });
    expect(h).toMatchObject({ kind: 'countdown', daysLeft: 5, nextPeriod: '2026-09-23', cycleDay: 24, phase: 'luteal', fertility: 'low' });
  });

  it('regl sırasında kaçıncı gün', () => {
    const h = heroFor({ mode: 'cycle', periods: [P('2026-09-16', '2026-09-20')], profile, pregnancyLmp: null, today: new Date(2026, 8, 18) });
    expect(h).toMatchObject({ kind: 'period', periodDay: 3, phase: 'menstrual' });
  });

  it('beklenen başlangıç geçtiyse gecikme', () => {
    const h = heroFor({ mode: 'cycle', periods: [P('2026-08-01', '2026-08-05')], profile, pregnancyLmp: null, today: new Date(2026, 8, 3) });
    expect(h).toEqual({ kind: 'late', daysLate: 5, cycleDay: 34 }); // 1 Ağu + 28 = 29 Ağu → 3 Eyl'de 5 gün
  });

  it('yumurtlama günü yüksek, doğurgan pencere orta ihtimal', () => {
    const base = { mode: 'ttc' as const, periods: [P('2026-09-01', '2026-09-05')], profile, pregnancyLmp: null };
    expect(heroFor({ ...base, today: new Date(2026, 8, 15) })).toMatchObject({ kind: 'ttc', fertility: 'high', inWindow: true, peak: 'today' });
    expect(heroFor({ ...base, today: new Date(2026, 8, 11) })).toMatchObject({ kind: 'ttc', fertility: 'medium', inWindow: true });
    // Madde 2: pencereye kalan gün
    expect(heroFor({ ...base, today: new Date(2026, 8, 7) })).toMatchObject({ kind: 'ttc', inWindow: false, daysToFertile: 3, ovulation: '2026-09-15' });
    // Regl modunda geri sayım kalır
    expect(heroFor({ ...base, mode: 'cycle', today: new Date(2026, 8, 15) })).toMatchObject({ kind: 'countdown', fertility: 'high' });
  });

  it('gebelik haftası ve doğuma kalan gün', () => {
    const h = heroFor({ mode: 'pregnancy', periods: [], profile, pregnancyLmp: '2026-09-01', today: new Date(2026, 10, 24) });
    expect(h).toEqual({ kind: 'pregnancy', week: 12, day: 0, daysToDue: 196, dueDate: '2027-06-08' });
  });

  it('perimenopozda son reglden bu yana geçen gün', () => {
    const h = heroFor({ mode: 'perimenopause', periods: [P('2026-10-01', '2026-10-04')], profile, pregnancyLmp: null, today: new Date(2026, 10, 24) });
    expect(h).toEqual({ kind: 'perimenopause', daysSince: 54 });
  });
});

describe('hızlı kayıt ve story', () => {
  const get = (o: unknown, p: string) => p.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown>)?.[k], o);
  it('hızlı kayıt öğeleri katalogda var', () => {
    for (const items of Object.values(QUICK_ITEMS)) for (const i of items) if (!i.openLog) expect(ALL_ITEMS[i.id]).toBeDefined();
  });
  it('story başlıkları her iki dilde var', () => {
    for (const s of STORY_TOPICS) {
      expect(typeof get(tr, `today.story.${s.id}`)).toBe('string');
      expect(typeof get(en, `today.story.${s.id}`)).toBe('string');
    }
  });
});
