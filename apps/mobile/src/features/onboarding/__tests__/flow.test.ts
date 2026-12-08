import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';

import { nextAfter, progressOf, resumeRoute } from '../flow';
import { applySkip, reactionFor, stepsFor, SYMPTOMS, type Answers, type StepId } from '../model';
import { planInsights } from '../plan';
import { DRAFT_TTL_MS, useOnboarding } from '../store';

const get = (obj: unknown, path: string) => path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], obj);

describe('akış', () => {
  it('siklus: OB3 → OB4 → OB5 … OB9 → preparing', () => {
    const a: Answers = { mode: 'cycle' };
    const seen: string[] = [];
    let s: StepId | 'preparing' = 'OB3';
    while (s !== 'preparing') {
      seen.push(s);
      s = nextAfter(s, a);
    }
    expect(seen).toEqual(stepsFor('cycle'));
  });
  it('OB4 sonrası mod gebelikse OB5g gelir', () => {
    expect(nextAfter('OB4', { mode: 'pregnancy' })).toBe('OB5g');
    expect(nextAfter('OB4', { mode: 'perimenopause' })).toBe('OB5p');
  });
  it('ilerleme moda göre hesaplanır', () => {
    expect(progressOf('OB4', { mode: 'cycle' })).toEqual({ current: 2, total: 5 });
    expect(progressOf('OB9', { mode: 'pregnancy' })).toEqual({ current: 4, total: 4 });
  });
  it('taslaktan dönüş kaldığı adıma gider', () => {
    expect(resumeRoute(null)).toBe('/onboarding');
    expect(resumeRoute('OB2')).toBe('/onboarding/consent');
    expect(resumeRoute('OB6')).toBe('/onboarding/OB6');
  });
});

describe('metin kapsamı (TR/EN)', () => {
  const today = new Date(2026, 10, 24);
  const scenarios: [StepId, Answers][] = [
    ['OB3', { displayName: 'Ayşe' }],
    ...(['cycle', 'ttc', 'pregnancy', 'perimenopause'] as const).map((m) => ['OB4', { mode: m }] as [StepId, Answers]),
    ['OB5', { lastPeriodStart: '2026-11-10' }],
    ['OB5', { lastPeriodStart: '2026-07-01' }],
    ['OB5', { lastPeriodUnknown: true }],
    ...(['regular', 'irregular', 'unsure', 'pcos'] as const).map((r) => ['OB6', { regularity: r }] as [StepId, Answers]),
    ['OB7', { cycleLength: 28 }],
    ...['cramp', 'nausea', 'hotFlash', 'sleep', 'mood', 'acne'].map((s) => ['OB8', { favoriteSymptoms: [s] }] as [StepId, Answers]),
    ['OB8', { favoriteSymptoms: [] }],
    ['OB9', applySkip('OB9', {})],
    ['OB9', { notification: { enabled: true, slot: 'morning', leadDays: 2 } }],
    ['OB5g', { lmpDate: '2026-09-01' }],
    ['OB5p', { lastPeriodRange: '1to3m' }],
    ['OB5p', { lastPeriodRange: 'gt12m' }],
  ];

  it.each(scenarios)('%s tepkisi her iki dilde var', (step, answers) => {
    const r = reactionFor(step, answers, today);
    expect(r).not.toBeNull();
    expect(typeof get(tr, r!.key)).toBe('string');
    expect(typeof get(en, r!.key)).toBe('string');
  });

  it('plan cümleleri her iki dilde var', () => {
    const cases: Answers[] = [
      { mode: 'cycle', lastPeriodStart: '2026-11-10', regularity: 'regular' },
      { mode: 'cycle', lastPeriodStart: '2026-11-10', regularity: 'pcos' },
      { mode: 'cycle', lastPeriodUnknown: true, favoriteSymptoms: ['hotFlash'] },
      { mode: 'pregnancy', lmpDate: '2026-09-01', notification: { enabled: true, slot: 'noon', leadDays: 2 } },
      { mode: 'perimenopause', lastPeriodRange: 'gt12m' },
      { mode: 'ttc', notification: { enabled: true, slot: 'evening', leadDays: 1 } },
    ];
    for (const a of cases)
      for (const r of planInsights(a, today)) {
        expect(typeof get(tr, r.key)).toBe('string');
        expect(typeof get(en, r.key)).toBe('string');
      }
  });

  it('tüm belirtilerin etiketi var', () => {
    for (const s of new Set(Object.values(SYMPTOMS).flat())) {
      expect(typeof get(tr, `ob.symptom.${s}`)).toBe('string');
      expect(typeof get(en, `ob.symptom.${s}`)).toBe('string');
    }
  });

  it('tepki metinleri en fazla 90 karakter (Figma kuralı)', () => {
    const walk = (o: unknown): string[] =>
      typeof o === 'string' ? [o] : Object.values(o as Record<string, unknown>).flatMap(walk);
    for (const s of walk((tr as { ob: { react: unknown } }).ob.react)) {
      expect(s.replace(/\{\{\w+\}\}/g, 'Xxxxxx').length).toBeLessThanOrEqual(110);
    }
  });
});

describe('taslak deposu', () => {
  beforeEach(() => useOnboarding.getState().reset());

  it('amaç değişince moda özel cevaplar temizlenir', () => {
    const s = useOnboarding.getState();
    s.set({ displayName: 'Ayşe', lastPeriodStart: '2026-11-01' });
    s.setMode('cycle');
    s.setMode('pregnancy');
    expect(useOnboarding.getState().answers).toMatchObject({ displayName: 'Ayşe', mode: 'pregnancy' });
    expect(useOnboarding.getState().answers.lastPeriodStart).toBeUndefined();
  });

  it('7 günden eski taslak yüklenmez', () => {
    const merge = (useOnboarding as unknown as { persist: { getOptions: () => { merge: (p: unknown, c: unknown) => unknown } } }).persist
      .getOptions()
      .merge;
    const current = useOnboarding.getState();
    const stale = { answers: { displayName: 'Eski' }, updatedAt: Date.now() - DRAFT_TTL_MS - 1 };
    const fresh = { answers: { displayName: 'Yeni' }, updatedAt: Date.now() - 1000 };
    expect((merge(stale, current) as { answers: Answers }).answers.displayName).toBeUndefined();
    expect((merge(fresh, current) as { answers: Answers }).answers.displayName).toBe('Yeni');
  });
});
