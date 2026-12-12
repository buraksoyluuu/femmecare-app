import en from '@/i18n/locales/en.json';
import tr from '@/i18n/locales/tr.json';
import { lunaXml, lookForPhase, LUNA_ACCESSORIES } from '@/components/fc/lunaSvg';
import { WARDROBE } from '@/features/rewards/api';
import { parseLunaStyle } from '@/features/rewards/lunaStyle';

import { personalSuggestions } from '../suggest';

const get = (o: unknown, p: string) => p.split('.').reduce<unknown>((a, k) => (a as Record<string, unknown>)?.[k], o);

describe('Luna önerileri', () => {
  it('kayda dayalı öneri önce gelir', () => {
    const s = personalSuggestions({ mode: 'cycle', phase: 'luteal', cycleDay: 24, recent: ['headache'] });
    expect(s[0]).toMatchObject({ q: 'headache', reason: 'logged' });
    expect(s.some((x) => x.q === 'cravings' && x.reason === 'phase.luteal')).toBe(true);
  });
  it('gebelikte kanama/kramp kaydı → hekime ne zaman sorusu', () => {
    const s = personalSuggestions({ mode: 'pregnancy', pregWeek: 20, recent: ['cramp'] });
    expect(s[0].q).toBe('pregPain');
    expect(s.some((x) => x.q === 'cramp')).toBe(false);
  });
  it('gecikmede "neden gecikti" önerisi', () => {
    expect(personalSuggestions({ mode: 'cycle', lateDays: 6, recent: [] })[0].q).toBe('late');
  });
  it('her kategoride en az bir öneri ve tüm metinler TR/EN var', () => {
    for (const mode of ['cycle', 'ttc', 'pregnancy', 'perimenopause'] as const) {
      for (const phase of ['menstrual', 'follicular', 'ovulation', 'luteal'] as const) {
        const s = personalSuggestions({ mode, phase, cycleDay: 3, lateDays: 2, pregWeek: 12, recent: ['headache', 'very_heavy', 'cravings', 'anxious', 'sad', 'acne', 'hotFlash', 'nausea', 'fatigue', 'moodSwings', 'bloating'] });
        for (const c of ['forYou', 'pain', 'mood', 'nutrition']) expect(s.some((x) => x.cat === c)).toBe(true);
        for (const x of s) {
          for (const loc of [tr, en]) {
            expect(typeof get(loc, `luna.suggest.q.${x.q}`)).toBe('string');
            expect(typeof get(loc, `luna.suggest.why.${x.reason}`)).toBe('string');
          }
        }
      }
    }
  });
});

describe('Luna çizimi', () => {
  it('her dolap öğesinin çizimi var', () => {
    for (const w of WARDROBE) expect(LUNA_ACCESSORIES).toContain(w.id);
  });
  it('faz → hal', () => {
    expect(lookForPhase('menstrual')).toBe('period');
    expect(lookForPhase('luteal')).toBe('luteal');
    expect(lookForPhase(null, 'pregnancy')).toBe('pregnancy');
  });
  it('geçerli SVG üretir', () => {
    const x = lunaXml({ look: 'ovulation', items: ['scarf', 'glasses'], color: 'mint', bg: 'night' });
    expect(x.startsWith('<svg')).toBe(true);
    expect(x.endsWith('</svg>')).toBe(true);
    expect(x).toContain('#3FAE84');
    expect(x).toContain('M110.5 30.6998'); // Figma FC/Luna gövdesi
  });
  it('kilitli renk/arka plan varsayılana düşer', () => {
    const allowed = { start: true, partner: false, pro: false, streak_3: false, streak_7: false, stories_5: false, first_log: true, logs_30: false, cycles_3: false, stories_20: false };
    expect(parseLunaStyle({ color: 'lilac', bg: 'night', home: false }, allowed)).toEqual({ color: 'pink', bg: 'none', home: false });
    expect(parseLunaStyle({ color: 'mint', bg: 'mint' }, allowed)).toEqual({ color: 'mint', bg: 'mint', home: true });
  });
});
