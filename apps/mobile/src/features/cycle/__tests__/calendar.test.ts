import { ALL_ITEMS, categoriesFor, cycleSeverity, entryCount, needsWarning, toggleEntry } from '@/features/log/catalog';
import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';

import {
  changeCount,
  cycleDayInfo,
  cycleStats,
  dayType,
  editWarnings,
  effectiveSettings,
  groupDays,
  isSelectable,
  monthGrid,
  periodDaySet,
  periodsToSave,
  predictedDays,
  predictionFor,
  type DayContext,
  type Period,
} from '../calendar';

const P = (start: string, end: string): Period => ({ start, end });
const today = new Date(2026, 9, 17); // 17 Ekim 2026 (Figma T1 örneği)

describe('ay ızgarası (T1)', () => {
  it('Ekim 2026 Pazartesi başlar, 5 hafta, ilk hücre 28 Eylül', () => {
    const g = monthGrid(2026, 9);
    expect(g).toHaveLength(5);
    expect(g[0][0]).toEqual({ date: '2026-09-28', inMonth: false });
    expect(g[0][3]).toEqual({ date: '2026-10-01', inMonth: true });
    expect(g[4][6]).toEqual({ date: '2026-11-01', inMonth: false });
  });
  it('Şubat 2027 için 4–6 hafta arası', () => {
    const g = monthGrid(2027, 1);
    expect(g.length).toBeGreaterThanOrEqual(4);
    expect(g.flat().filter((d) => d.inMonth)).toHaveLength(28);
  });
});

describe('dönem gruplama', () => {
  it('ardışık günleri birleştirir, boşlukta böler', () => {
    expect(groupDays(['2026-10-16', '2026-10-14', '2026-10-15', '2026-10-20'])).toEqual([P('2026-10-14', '2026-10-16'), P('2026-10-20', '2026-10-20')]);
  });
  it('ay sınırını geçen dönem', () => {
    expect(groupDays(['2026-09-30', '2026-10-01'])).toEqual([P('2026-09-30', '2026-10-01')]);
  });
  it('gün kümesine geri dönüş kayıpsız', () => {
    const ps = [P('2026-09-16', '2026-09-20'), P('2026-10-14', '2026-10-17')];
    expect(groupDays(periodDaySet(ps))).toEqual(ps);
  });
});

describe('düzenleme kuralları', () => {
  it('T9 gelecek gün seçilemez', () => {
    expect(isSelectable('2026-10-18', today)).toBe(false);
    expect(isSelectable('2026-10-17', today)).toBe(true);
  });
  it('T10 10 günden uzun regl uyarısı', () => {
    const w = editWarnings([P('2026-10-01', '2026-10-13')]);
    expect(w).toEqual([{ kind: 'longPeriod', period: P('2026-10-01', '2026-10-13'), days: 13 }]);
  });
  it('T11 21 günden kısa döngü uyarısı (16 Eylül → 1 Ekim = 15 gün)', () => {
    const w = editWarnings([P('2026-10-01', '2026-10-03'), P('2026-09-16', '2026-09-20')]);
    expect(w).toEqual([{ kind: 'shortCycle', from: '2026-09-16', to: '2026-10-01', days: 15 }]);
  });
  it('değişiklik sayısı', () => {
    expect(changeCount(new Set(['a', 'b']), new Set(['b', 'c', 'd']))).toBe(3);
  });
  it('kaydedilecek aralık, ay dışına taşan dönemi bütün kapsar', () => {
    const after = periodDaySet([P('2026-09-29', '2026-10-02'), P('2026-10-26', '2026-10-28')]);
    const r = periodsToSave(after, '2026-10-01', '2026-10-31');
    expect(r.from).toBe('2026-09-29');
    expect(r.periods).toHaveLength(2);
  });
});

describe('istatistik ve tahmin', () => {
  const periods = [P('2026-07-15', '2026-07-19'), P('2026-08-12', '2026-08-16'), P('2026-09-16', '2026-09-20'), P('2026-10-14', '2026-10-17')];
  it('döngü uzunlukları ve ortalamalar', () => {
    const s = cycleStats(periods);
    expect(s.cycleLengths.map((c) => c.days)).toEqual([28, 35, 28]);
    expect(s.avgCycle).toBe(30);
    expect(s.avgPeriod).toBe(5);
    expect(s.lastStart).toBe('2026-10-14');
  });
  it('en az 2 döngü yoksa profil değeri kullanılır', () => {
    const s = cycleStats([P('2026-10-14', '2026-10-17')]);
    expect(effectiveSettings(s, { cycleLength: 31, periodLength: 6, regularity: 'regular' }).cycleLength).toBe(31);
  });
  it('tahmin son regl + ortalama döngü', () => {
    const p = predictionFor(periods, { cycleLength: 28, periodLength: 5, regularity: 'regular' }, today);
    expect(p.kind).toBe('range') // 28–35 gün oynaması: düzenli seçilse de aralık açılır;
    if (p.kind !== 'none') expect(p.nextPeriod).toEqual(new Date(2026, 10, 13));
  });
});

describe('gün türü', () => {
  const periods = [P('2026-10-14', '2026-10-17')];
  const prediction = predictionFor(periods, { cycleLength: 28, periodLength: 5, regularity: 'regular' }, today);
  const ctx: DayContext = {
    today: '2026-10-17',
    periodDays: periodDaySet(periods),
    logDays: new Set(),
    prediction,
    predictedPeriodLength: 5,
    showFertility: true,
  };
  const pd = predictedDays(prediction, 5);
  it('bugün regl günüyse periodToday', () => expect(dayType('2026-10-17', true, ctx, pd)).toBe('periodToday'));
  it('regl günü', () => expect(dayType('2026-10-15', true, ctx, pd)).toBe('period'));
  it('diğer ay soluk', () => expect(dayType('2026-09-30', false, ctx, pd)).toBe('muted'));
  it('yumurtlama ve doğurgan günler (sonraki regl 11 Kasım → yumurtlama 28 Ekim)', () => {
    expect(dayType('2026-10-28', true, ctx, pd)).toBe('ovulation');
    expect(dayType('2026-10-25', true, ctx, pd)).toBe('fertile');
  });
  it('tahmini regl kesikli', () => expect(dayType('2026-11-12', true, ctx, pd)).toBe('predicted'));
  it('perimenopozda doğurganlık gösterilmez', () => expect(dayType('2026-10-28', true, { ...ctx, showFertility: false }, pd)).toBe('normal'));
});

describe('faz', () => {
  const periods = [P('2026-10-14', '2026-10-17')];
  it('regl günleri menstrual', () => expect(cycleDayInfo('2026-10-15', periods, 28)).toEqual({ cycleDay: 2, phase: 'menstrual' }));
  it('14. gün yumurtlama', () => expect(cycleDayInfo('2026-10-27', periods, 28)?.phase).toBe('ovulation'));
  it('24. gün luteal', () => expect(cycleDayInfo('2026-11-06', periods, 28)).toEqual({ cycleDay: 24, phase: 'luteal' }));
  it('kayıt yoksa bilgi yok', () => expect(cycleDayInfo('2026-10-01', periods, 28)).toBeNull());
});

describe('günlük kayıt kataloğu', () => {
  it('dokunma ekler/kaldırır, uzun basma şiddeti 1→2→3→1 döndürür', () => {
    let e = toggleEntry({}, 'cramp');
    expect(e).toEqual({ cramp: 1 });
    e = cycleSeverity(e, 'cramp');
    e = cycleSeverity(e, 'cramp');
    expect(e.cramp).toBe(3);
    expect(cycleSeverity(e, 'cramp').cramp).toBe(1);
    expect(toggleEntry(e, 'cramp')).toEqual({});
  });
  it('kayıt sayısı', () => {
    expect(entryCount({ flow: 'light', entries: { cramp: 1, acne: 2 }, note: ' not ', bbt: 36.5, water: 0 })).toBe(5);
  });
  it('çok yoğun kanama ve uyarı öğeleri K3 açar', () => {
    expect(needsWarning('very_heavy')).toBe(true);
    expect(needsWarning('light', 'discharge.unusual')).toBe(true);
    expect(needsWarning('light', 'cramp')).toBe(false);
  });
  it('moda göre setler: gebelik ve perimenopoz', () => {
    expect(categoriesFor('pregnancy').some((c) => c.id === 'pregnancy')).toBe(true);
    expect(categoriesFor('pregnancy').some((c) => c.id === 'flowExtra')).toBe(false);
    expect(categoriesFor('perimenopause').some((c) => c.id === 'peri')).toBe(true);
  });
  it('tüm öğe ve kategorilerin TR/EN etiketi var', () => {
    const get = (o: unknown, p: string) => p.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown>)?.[k], o);
    for (const id of Object.keys(ALL_ITEMS)) {
      expect([id, typeof get(tr, `log.item.${id}`)]).toEqual([id, 'string']);
      expect([id, typeof get(en, `log.item.${id}`)]).toEqual([id, 'string']);
    }
    for (const c of categoriesFor('cycle').concat(categoriesFor('pregnancy'), categoriesFor('perimenopause'))) {
      expect([c.id, typeof get(tr, `log.cat.${c.id}`)]).toEqual([c.id, 'string']);
      expect([c.id, typeof get(en, `log.cat.${c.id}`)]).toEqual([c.id, 'string']);
    }
  });
});

describe('süren regl (yalnızca bugün girildi)', () => {
  const { ongoingPeriodDays } = jest.requireActual('../calendar') as typeof import('../calendar');
  it('kalan günler hemen tahmini regl', () => {
    expect([...ongoingPeriodDays([{ start: '2026-12-13', end: '2026-12-13' }], '2026-12-13', 4)]).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
  });
  it('dün girildiyse bugünden sonrası', () => {
    expect([...ongoingPeriodDays([{ start: '2026-12-12', end: '2026-12-12' }], '2026-12-13', 5)]).toEqual(['2026-12-14', '2026-12-15', '2026-12-16']);
  });
  it('kayıt 2+ gün önce bittiyse ya da süre dolduysa yok', () => {
    expect(ongoingPeriodDays([{ start: '2026-12-09', end: '2026-12-10' }], '2026-12-13', 6).size).toBe(0);
    expect(ongoingPeriodDays([{ start: '2026-12-08', end: '2026-12-12' }], '2026-12-13', 5).size).toBe(0);
  });
});
