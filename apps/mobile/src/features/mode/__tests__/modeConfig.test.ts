import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';
import { storiesForMode } from '@/features/content/api';
import { MODE_CONFIG, periStatus } from '../config';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const get = (o: unknown, path: string): unknown => path.split('.').reduce<unknown>((a, k) => (a as Record<string, unknown> | undefined)?.[k], o);
const flat = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(flat) : []);

/** Madde 1 kabul: her modun ekran metinleri başka modun terimini içermez. */
describe.each(Object.values(MODE_CONFIG))('mod: $mode', (cfg) => {
  const screenTexts = (L: unknown) => [
    get(L, cfg.headerSub),
    ...flat(get(L, `relief.sets.${cfg.relief}`)),
    get(L, `relief.sub.${cfg.relief}`),
    ...(cfg.calendar.sinceLastSummary ? flat(get(L, 'cal.peri')) : []),
    ...(cfg.logTitle === 'sinceLastPeriod' ? [get(L, 'log.sinceLast'), get(L, 'log.noLastPeriod')] : []),
  ];

  it('metinler TR ve EN’de eksiksiz', () => {
    for (const L of [tr, en]) for (const x of screenTexts(L)) expect(typeof x).toBe('string');
  });

  it('başka modun terimi geçmiyor', () => {
    if (!cfg.forbiddenTerms) return;
    for (const L of [tr, en]) for (const x of screenTexts(L)) expect(String(x)).not.toMatch(cfg.forbiddenTerms);
  });

  it('takvim katmanları', () => {
    if (cfg.mode === 'perimenopause' || cfg.mode === 'pregnancy') expect(cfg.calendar.fertility).toBe(false);
    if (cfg.mode === 'perimenopause') expect(cfg.calendar.predictedPeriod).toBe(false);
  });
});

describe('hikâye filtresi', () => {
  const st = (id: string, topic: string, title: string) =>
    ({ id, topic, title, slides: [], locale: 'tr', modes: [], article_id: null, sort: 0, approved_by: null, published_at: null }) as never;
  const list = [
    st('1', 'exercise', 'Foliküler evrede yoğun antrenman'),
    st('2', 'hotFlash', 'Sıcak basmasında serinleme'),
    st('3', 'pms', 'PMS için 3 ipucu'),
    st('4', 'birthPrep', 'Doğum çantası listesi'),
  ];
  const ids = (m: Parameters<typeof storiesForMode>[1]) => storiesForMode(list, m).map((s: { id: string }) => s.id);
  it('perimenopozda foliküler/PMS hikâyesi çıkmaz', () => {
    expect(ids('perimenopause')).toEqual(['2']);
  });
  it('gebelikte doğum hazırlığı var, PMS ve foliküler yok', () => {
    expect(ids('pregnancy')).toEqual(['4']);
  });
  it('regl modunda sıcak basması ve doğum çantası yok', () => {
    expect(ids('cycle')).toEqual(['1', '3']);
  });
});

describe('perimenopoz durum', () => {
  it('12 ay eşiği', () => {
    expect(periStatus(null)).toEqual({ kind: 'noData' });
    expect(periStatus(30).kind).toBe('recent');
    expect(periStatus(90).kind).toBe('gap');
    expect(periStatus(400).kind).toBe('threshold');
  });
});
