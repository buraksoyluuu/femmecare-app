import { predictNext } from '@/features/cycle/predict';

import {
  applySkip,
  canContinue,
  canSkip,
  changeMode,
  finalize,
  pregnancyFromEdd,
  pregnancyFromLmp,
  pregnancyFromWeeks,
  reactionFor,
  stepsFor,
  symptomReaction,
  validateLastPeriod,
  validateName,
} from '../model';
import { planInsights } from '../plan';

const today = new Date(2026, 10, 24); // 24 Kasım 2026

describe('adım akışı (OB-AKIŞ)', () => {
  it('siklus ve hamile kalmak 7 adım', () => {
    expect(stepsFor('cycle')).toHaveLength(7);
    expect(stepsFor('ttc')).toEqual(stepsFor('cycle'));
  });
  it('gebelik 5 adım, OB5g içerir', () => {
    expect(stepsFor('pregnancy')).toEqual(['OB3', 'OB4', 'OB5g', 'OB8', 'OB9']);
  });
  it('perimenopoz 5 adım, OB5p içerir', () => {
    expect(stepsFor('perimenopause')).toEqual(['OB3', 'OB4', 'OB5p', 'OB8', 'OB9']);
  });
  it('mod seçilmeden siklus akışı varsayılır', () => {
    expect(stepsFor(undefined)).toEqual(stepsFor('cycle'));
  });
});

describe('atlama varsayılanları (OB-KURAL)', () => {
  it('OB5g atlanamaz', () => expect(canSkip('OB5g')).toBe(false));
  it('OB4 atlanırsa cycle', () => expect(applySkip('OB4', {}).mode).toBe('cycle'));
  it('OB5 atlanırsa lastPeriodUnknown', () => expect(applySkip('OB5', {})).toMatchObject({ lastPeriodUnknown: true, lastPeriodStart: null }));
  it('OB6 atlanırsa unsure', () => expect(applySkip('OB6', {}).regularity).toBe('unsure'));
  it('OB7 atlanırsa 28/5 ve tahmini', () =>
    expect(applySkip('OB7', {})).toMatchObject({ cycleLength: 28, periodLength: 5, lengthsEstimated: true }));
  it('OB9 atlanırsa bildirim kapalı', () => expect(applySkip('OB9', {}).notification?.enabled).toBe(false));
  it('OB5p atlanırsa 3to12m', () => expect(applySkip('OB5p', {}).lastPeriodRange).toBe('3to12m'));
});

describe('amaç değişimi', () => {
  it('siklus ↔ ttc arasında cevaplar korunur', () => {
    const a = changeMode({ mode: 'cycle', lastPeriodStart: '2026-11-01', cycleLength: 30 }, 'ttc');
    expect(a).toMatchObject({ mode: 'ttc', lastPeriodStart: '2026-11-01', cycleLength: 30 });
  });
  it('siklus → gebelik moda özel cevapları temizler, ismi korur', () => {
    const a = changeMode({ displayName: 'Ayşe', mode: 'cycle', lastPeriodStart: '2026-11-01', favoriteSymptoms: ['cramp'] }, 'pregnancy');
    expect(a).toEqual({ displayName: 'Ayşe', mode: 'pregnancy', favoriteSymptoms: undefined, notification: undefined });
  });
});

describe('doğrulama', () => {
  it('isim 1–30, yalnız boşluk olmaz', () => {
    expect(validateName('   ')).toEqual({ ok: false, reason: 'empty' });
    expect(validateName('a'.repeat(31))).toEqual({ ok: false, reason: 'tooLong' });
    expect(validateName('  Ayşe ')).toEqual({ ok: true, value: 'Ayşe' });
  });
  it('son regl: gelecek yok, 12 ay sınırı, 90+ gün uyarı', () => {
    expect(validateLastPeriod(new Date(2026, 10, 25), today)).toEqual({ ok: false, reason: 'future' });
    expect(validateLastPeriod(new Date(2025, 10, 1), today)).toEqual({ ok: false, reason: 'tooOld' });
    expect(validateLastPeriod(new Date(2026, 7, 1), today)).toEqual({ ok: true, old: true });
    expect(validateLastPeriod(new Date(2026, 10, 1), today)).toEqual({ ok: true, old: false });
  });
  it('gebelik: SAT 0–42 hafta, TDT ≤ 40 hafta ileri, geçmiş TDT reddedilir', () => {
    expect(pregnancyFromLmp(new Date(2026, 10, 25), today)).toEqual({ ok: false, reason: 'lmpFuture' });
    expect(pregnancyFromLmp(new Date(2025, 10, 1), today)).toEqual({ ok: false, reason: 'lmpTooOld' });
    expect(pregnancyFromEdd(new Date(2026, 10, 1), today)).toEqual({ ok: false, reason: 'eddPast' });
    expect(pregnancyFromEdd(new Date(2027, 11, 1), today)).toEqual({ ok: false, reason: 'eddTooFar' });
  });
  it('gebelik haftası hesabı', () => {
    const r = pregnancyFromLmp(new Date(2026, 8, 1), today); // 84 gün
    expect(r).toMatchObject({ ok: true, weeks: 12, days: 0 });
    expect(pregnancyFromWeeks(20, 3, today)).toMatchObject({ ok: true, weeks: 20, days: 3 });
    // TDT 280 gün sonra ise bugün 0. hafta
    expect(pregnancyFromEdd(new Date(2027, 7, 31), today)).toMatchObject({ ok: true, weeks: 0, days: 0 });
  });
});

describe('Luna tepkileri (OB-METİN)', () => {
  it('OB8 öncelik sırası: kramp > bulantı > sıcak basması > uyku > ruh hali', () => {
    expect(symptomReaction(['mood', 'sleep', 'cramp'], false)?.key).toBe('ob.react.ob8.cramp');
    expect(symptomReaction(['mood', 'hotFlash'], false)?.key).toBe('ob.react.ob8.hotFlash');
    expect(symptomReaction(['acne', 'bloating'], false)).toEqual({ key: 'ob.react.ob8.other', params: { n: 2 } });
    expect(symptomReaction([], true)?.key).toBe('ob.react.ob8.none');
  });
  it('OB5: 90 günden eski tarih doktor önerisi tepkisi verir', () => {
    expect(reactionFor('OB5', { lastPeriodStart: '2026-07-01' }, today)?.key).toBe('ob.react.ob5.old');
    expect(reactionFor('OB5', { lastPeriodStart: '2026-11-10' }, today)?.key).toBe('ob.react.ob5.date');
    expect(reactionFor('OB5', { lastPeriodUnknown: true }, today)?.key).toBe('ob.react.ob5.unknown');
  });
  it('OB3: isim yoksa hitapsız (tepki yok)', () => {
    expect(reactionFor('OB3', { displayName: null }, today)).toBeNull();
  });
});

describe('devam koşulları', () => {
  it('OB5 tarih ya da hatırlamıyorum ister', () => {
    expect(canContinue('OB5', {})).toBe(false);
    expect(canContinue('OB5', { lastPeriodUnknown: true })).toBe(true);
  });
  it('OB8 boş seçimle devam edebilir', () => expect(canContinue('OB8', {})).toBe(true));
});

describe('finalize', () => {
  it('eksik siklus alanlarını varsayılanla doldurur ve sınırlar', () => {
    const f = finalize({ mode: 'cycle', cycleLength: 120 });
    expect(f).toMatchObject({ cycleLength: 90, periodLength: 5, regularity: 'unsure', lastPeriodUnknown: true, lengthsEstimated: true });
  });
});

describe('tahmin ve plan (OB11)', () => {
  it('düzenli döngüde tek gün', () => {
    const p = predictNext({ lastPeriodStart: '2026-11-10', cycleLength: 28, periodLength: 5, regularity: 'regular' }, today);
    expect(p.kind).toBe('single');
    if (p.kind !== 'none') expect(p.nextPeriod).toEqual(new Date(2026, 11, 8));
  });
  it('geçmişte kalan tahmini bugünden sonrasına taşır', () => {
    const p = predictNext({ lastPeriodStart: '2026-09-01', cycleLength: 28, periodLength: 5, regularity: 'regular' }, today);
    if (p.kind !== 'none') expect(p.nextPeriod >= today).toBe(true);
  });
  it('PCOS aralık verir', () => {
    const p = predictNext({ lastPeriodStart: '2026-11-10', cycleLength: 35, periodLength: 5, regularity: 'pcos' }, today);
    expect(p.kind).toBe('range');
  });
  it('tarih yoksa "ilk reglini işaretle"', () => {
    const [first, second] = planInsights({ mode: 'cycle', lastPeriodUnknown: true }, today);
    expect(first.key).toBe('ob.plan.noDate');
    expect(second.key).toBe('ob.plan.default');
  });
  it('bildirim kapalıysa öncelikli belirti cümlesi', () => {
    const [, second] = planInsights({ mode: 'cycle', favoriteSymptoms: ['sleep', 'cramp'] }, today);
    expect(second.key).toBe('ob.plan.symptom.cramp');
  });
  it('gebelikte hafta ve haftalık bildirim', () => {
    const [first, second] = planInsights(
      { mode: 'pregnancy', lmpDate: '2026-09-01', notification: { enabled: true, slot: 'morning', leadDays: 2 } },
      today,
    );
    expect(first).toEqual({ key: 'ob.plan.pregnancy', params: { week: 12, trimester: 1, date: '2027-06-08' } });
    expect(second.key).toBe('ob.plan.notifyWeekly');
  });
});
