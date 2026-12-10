/**
 * Onboarding 2.0 — kurallar (Figma bölüm 25: OB-AKIŞ 281:5753, OB-KURAL 281:6044, OB-METİN 281:5901).
 * Bu dosya UI'dan bağımsızdır; tüm iş kuralları burada ve birim testleriyle korunur.
 */

export type Mode = 'cycle' | 'ttc' | 'pregnancy' | 'perimenopause';
export type Regularity = 'regular' | 'irregular' | 'unsure' | 'pcos';
export type PeriRange = 'lt1m' | '1to3m' | '3to12m' | 'gt12m';
export type NotifSlot = 'morning' | 'noon' | 'evening';

export type StepId =
  | 'OB3' // isim
  | 'OB4' // amaç
  | 'OB5' // son regl (siklus / ttc)
  | 'OB5g' // gebelik tarihi
  | 'OB5p' // perimenopoz son regl
  | 'OB6' // düzenlilik
  | 'OB7' // süreler
  | 'OB8' // belirtiler
  | 'OB9'; // bildirim

export type Answers = {
  displayName?: string | null;
  /** İsteğe bağlı; yaş uygun gösterim için (madde 9). */
  birthYear?: number | null;
  mode?: Mode;
  // siklus / ttc
  lastPeriodStart?: string | null; // YYYY-MM-DD
  lastPeriodUnknown?: boolean;
  regularity?: Regularity;
  cycleLength?: number;
  periodLength?: number;
  lengthsEstimated?: boolean;
  // gebelik
  lmpDate?: string | null;
  eddDate?: string | null;
  gestationWeeks?: number | null;
  gestationDays?: number | null;
  // perimenopoz
  lastPeriodRange?: PeriRange;
  // ortak
  favoriteSymptoms?: string[];
  notification?: { enabled: boolean; slot: NotifSlot; leadDays: 1 | 2 | 3 };
};

export type Consent = { version: string; acceptedAt: string; ageConfirmed: true };

export const DEFAULTS = {
  cycleLength: 28,
  periodLength: 5,
  notification: { enabled: false, slot: 'morning' as NotifSlot, leadDays: 2 as const },
};

export const LIMITS = {
  cycleLength: { min: 15, max: 90 },
  periodLength: { min: 1, max: 15 },
  name: { min: 1, max: 30 },
  lastPeriodMaxDaysBack: 365, // en fazla 12 ay geri
  lastPeriodWarnDays: 90, // 90 günden eski → uyarı tepkisi (⚕️)
  lmpMaxWeeksBack: 42,
  eddMaxWeeksAhead: 40,
};

/** Moda göre adım sırası (OB-AKIŞ). Ortak başlangıç OB0–OB2 ve sonrası OB10–OB12 bu listede yok. */
export function stepsFor(mode: Mode | undefined): StepId[] {
  switch (mode) {
    case 'pregnancy':
      return ['OB3', 'OB4', 'OB5g', 'OB9'];
    case 'perimenopause':
      return ['OB3', 'OB4', 'OB5p', 'OB9'];
    case 'ttc':
    case 'cycle':
    default:
      // B-29: belirtiler (OB8) ve düzen (OB6) onboarding'den çıktı; varsayılanla başlar, Ayarlar'dan değişir.
      return ['OB3', 'OB4', 'OB5', 'OB7', 'OB9'];
  }
}

/** OB5g atlanamaz (hafta hesabı için zorunlu). Diğerleri atlanabilir. */
export const canSkip = (step: StepId) => step !== 'OB5g';

/** Atlanırsa uygulanacak varsayılan (OB-KURAL "ATLANIRSA"). */
export function applySkip(step: StepId, a: Answers): Answers {
  switch (step) {
    case 'OB3':
      return { ...a, displayName: null };
    case 'OB4':
      return { ...a, mode: 'cycle' };
    case 'OB5':
      return { ...a, lastPeriodStart: null, lastPeriodUnknown: true };
    case 'OB6':
      return { ...a, regularity: 'unsure' };
    case 'OB7':
      return { ...a, cycleLength: DEFAULTS.cycleLength, periodLength: DEFAULTS.periodLength, lengthsEstimated: true };
    case 'OB8':
      return { ...a, favoriteSymptoms: [] };
    case 'OB9':
      return { ...a, notification: { ...DEFAULTS.notification, enabled: false } };
    case 'OB5p':
      return { ...a, lastPeriodRange: '3to12m' };
    case 'OB5g':
      return a;
  }
}

/** OB4'te amaç değişirse moda özel cevaplar temizlenir; diğerleri korunur. */
export function changeMode(a: Answers, mode: Mode): Answers {
  if (a.mode === mode) return a;
  const cycleFamily = (m?: Mode) => m === 'cycle' || m === 'ttc';
  if (cycleFamily(a.mode) && cycleFamily(mode)) return { ...a, mode };
  return {
    displayName: a.displayName,
    birthYear: a.birthYear,
    favoriteSymptoms: undefined,
    notification: a.notification,
    mode,
  };
}

// ---------------------------------------------------------------- doğrulama

const DAY = 86_400_000;
export const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseISODate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const daysBetween = (from: Date, to: Date) =>
  Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) / DAY);
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export type NameCheck = { ok: true; value: string } | { ok: false; reason: 'empty' | 'tooLong' };
export function validateName(raw: string): NameCheck {
  const value = raw.trim();
  if (value.length < LIMITS.name.min) return { ok: false, reason: 'empty' };
  if (value.length > LIMITS.name.max) return { ok: false, reason: 'tooLong' };
  return { ok: true, value };
}

export type LastPeriodCheck = { ok: true; old: boolean } | { ok: false; reason: 'future' | 'tooOld' };
export function validateLastPeriod(date: Date, today: Date): LastPeriodCheck {
  const ago = daysBetween(date, today);
  if (ago < 0) return { ok: false, reason: 'future' };
  if (ago > LIMITS.lastPeriodMaxDaysBack) return { ok: false, reason: 'tooOld' };
  return { ok: true, old: ago > LIMITS.lastPeriodWarnDays };
}

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const clampCycle = (n: number) => clamp(n, LIMITS.cycleLength.min, LIMITS.cycleLength.max);
export const clampPeriod = (n: number) => clamp(n, LIMITS.periodLength.min, LIMITS.periodLength.max);

export type PregnancyCheck =
  | { ok: true; lmp: Date; weeks: number; days: number }
  | { ok: false; reason: 'lmpFuture' | 'lmpTooOld' | 'eddTooFar' | 'eddPast' };

/** ⚕️ Naegele kuralı (SAT = SAT + 280 gün). Jinekolog onayına tabi. */
export const PREGNANCY_DAYS = 280;

export function pregnancyFromLmp(lmp: Date, today: Date): PregnancyCheck {
  const days = daysBetween(lmp, today);
  if (days < 0) return { ok: false, reason: 'lmpFuture' };
  if (days > LIMITS.lmpMaxWeeksBack * 7) return { ok: false, reason: 'lmpTooOld' };
  return { ok: true, lmp, weeks: Math.floor(days / 7), days: days % 7 };
}

export function pregnancyFromEdd(edd: Date, today: Date): PregnancyCheck {
  const ahead = daysBetween(today, edd);
  if (ahead < 0) return { ok: false, reason: 'eddPast' }; // → G2 doğum sonrası geçiş önerisi
  if (ahead > LIMITS.eddMaxWeeksAhead * 7) return { ok: false, reason: 'eddTooFar' };
  return pregnancyFromLmp(addDays(edd, -PREGNANCY_DAYS), today);
}

/** "Emin değilim" → hafta seçici. */
export function pregnancyFromWeeks(weeks: number, days: number, today: Date): PregnancyCheck {
  const w = clamp(Math.floor(weeks), 0, LIMITS.lmpMaxWeeksBack);
  const d = clamp(Math.floor(days), 0, 6);
  return pregnancyFromLmp(addDays(today, -(w * 7 + d)), today);
}

// ---------------------------------------------------------------- belirtiler

export const SYMPTOMS: Record<Mode, string[]> = {
  cycle: ['cramp', 'headache', 'bloating', 'acne', 'breastTenderness', 'fatigue', 'mood', 'sleep', 'backPain', 'cravings'],
  ttc: ['cramp', 'headache', 'bloating', 'acne', 'breastTenderness', 'fatigue', 'mood', 'sleep', 'backPain', 'cravings'],
  pregnancy: ['nausea', 'fatigue', 'heartburn', 'backPain', 'sleep', 'mood', 'swelling', 'headache'],
  perimenopause: ['hotFlash', 'nightSweats', 'sleep', 'mood', 'brainFog', 'jointPain', 'irregularPeriod', 'vaginalDryness', 'palpitations', 'heavyBleeding', 'headache'],
};

/** OB8 tepki önceliği: Kramp > Bulantı > Sıcak basması > Uyku sorunu > Ruh hali/kaygı > diğer. */
const SYMPTOM_PRIORITY = ['heavyBleeding', 'cramp', 'nausea', 'hotFlash', 'sleep', 'mood'] as const;

export type Reaction = { key: string; params?: Record<string, string | number> };

export function symptomReaction(selected: string[], noneSelected: boolean): Reaction | null {
  if (noneSelected) return { key: 'ob.react.ob8.none' };
  if (selected.length === 0) return null;
  const top = SYMPTOM_PRIORITY.find((s) => selected.includes(s));
  if (top) return { key: `ob.react.ob8.${top}` };
  return { key: 'ob.react.ob8.other', params: { n: selected.length } };
}

// ---------------------------------------------------------------- Luna tepkileri

export function reactionFor(step: StepId, a: Answers, today: Date): Reaction | null {
  switch (step) {
    case 'OB3':
      return a.displayName ? { key: 'ob.react.ob3', params: { name: a.displayName } } : null;
    case 'OB4':
      return a.mode ? { key: `ob.react.ob4.${a.mode}` } : null;
    case 'OB5':
      if (a.lastPeriodUnknown) return { key: 'ob.react.ob5.unknown' };
      if (!a.lastPeriodStart) return null;
      return validateLastPeriod(parseISODate(a.lastPeriodStart), today).ok &&
        (validateLastPeriod(parseISODate(a.lastPeriodStart), today) as { old: boolean }).old
        ? { key: 'ob.react.ob5.old' } // ⚕️
        : { key: 'ob.react.ob5.date' };
    case 'OB6':
      return a.regularity ? { key: `ob.react.ob6.${a.regularity}` } : null;
    case 'OB7':
      return a.cycleLength ? { key: 'ob.react.ob7' } : null;
    case 'OB8':
      return symptomReaction(a.favoriteSymptoms ?? [], a.favoriteSymptoms?.length === 0);
    case 'OB9':
      return a.notification ? { key: a.notification.enabled ? 'ob.react.ob9.yes' : 'ob.react.ob9.later' } : null;
    case 'OB5g':
      return a.lmpDate ? { key: 'ob.react.ob5g' } : null;
    case 'OB5p':
      if (!a.lastPeriodRange) return null;
      if (a.lastPeriodRange === 'gt12m') return { key: 'ob.react.ob5p.gt12m' }; // ⚕️
      if (a.lastPeriodRange === 'lt1m') return null;
      return { key: 'ob.react.ob5p.range' };
  }
}

/** Bir adımda "Devam" aktif mi? */
export function canContinue(step: StepId, a: Answers): boolean {
  switch (step) {
    case 'OB3':
      return a.displayName ? validateName(a.displayName).ok : false;
    case 'OB4':
      return Boolean(a.mode);
    case 'OB5':
      return Boolean(a.lastPeriodStart) || a.lastPeriodUnknown === true;
    case 'OB6':
      return Boolean(a.regularity);
    case 'OB7':
      return Boolean(a.cycleLength && a.periodLength);
    case 'OB8':
      return true;
    case 'OB9':
      return Boolean(a.notification);
    case 'OB5g':
      return Boolean(a.lmpDate);
    case 'OB5p':
      return Boolean(a.lastPeriodRange);
  }
}

/** Onboarding bitince eksik alanları varsayılanla tamamlar (OB-KURAL). */
export function finalize(a: Answers): Required<Pick<Answers, 'mode' | 'favoriteSymptoms' | 'notification'>> & Answers {
  const mode = a.mode ?? 'cycle';
  const base = {
    ...a,
    mode,
    displayName: a.displayName ?? null,
    favoriteSymptoms: a.favoriteSymptoms ?? [],
    notification: a.notification ?? DEFAULTS.notification,
  };
  if (mode === 'cycle' || mode === 'ttc') {
    const lengthsMissing = !a.cycleLength || !a.periodLength;
    return {
      ...base,
      lastPeriodStart: a.lastPeriodStart ?? null,
      lastPeriodUnknown: a.lastPeriodStart ? false : true,
      regularity: a.regularity ?? 'unsure',
      cycleLength: clampCycle(a.cycleLength ?? DEFAULTS.cycleLength),
      periodLength: clampPeriod(a.periodLength ?? DEFAULTS.periodLength),
      lengthsEstimated: lengthsMissing ? true : (a.lengthsEstimated ?? false),
    };
  }
  if (mode === 'perimenopause') return { ...base, lastPeriodRange: a.lastPeriodRange ?? '3to12m' };
  return base;
}

/** Madde 9: yaş (yıl bazında yaklaşık). */
export function ageFrom(birthYear: number | null | undefined, today = new Date()): number | null {
  if (!birthYear || birthYear < 1900) return null;
  return today.getFullYear() - birthYear;
}

/** "Gebe kalma ihtimali" göstergesi: kullanıcı tercihi; yoksa 19 yaş ve altında gizli. */
export function showFertilityChance(p: { show_fertility_chance?: boolean | null; birth_year?: number | null } | null | undefined, today = new Date()): boolean {
  if (p?.show_fertility_chance != null) return p.show_fertility_chance;
  const age = ageFrom(p?.birth_year, today);
  return age == null || age > 19;
}

/** İlk yıllarda düzensizlik bilgisi: 21 yaş altı ve 6'dan az döngü. */
export function youngCycleNote(birthYear: number | null | undefined, completedCycles: number, today = new Date()): boolean {
  const age = ageFrom(birthYear, today);
  return age != null && age < 21 && completedCycles < 6;
}

/**
 * Madde 7: gebelik tarih yöntemi → SAT (son adet tarihi) eşdeğeri.
 * ⚕️ Doğum tarihi: SAT+280 (Naegele). Ultrason: SAT = tarih − ölçülen gebelik yaşı.
 * Tüp bebek: tahmini doğum = transfer + 266 − embriyo yaşı → SAT = transfer − 14 − embriyo yaşı (3. gün: −17, 5. gün: −19).
 */
export type PregDateMethod = 'lmp' | 'edd' | 'ultrasound' | 'ivf';
export function lmpFromMethod(
  m: { method: 'lmp'; date: Date } | { method: 'edd'; date: Date } | { method: 'ultrasound'; date: Date; weeks: number; days: number } | { method: 'ivf'; date: Date; embryoDay: 3 | 5 },
): Date {
  switch (m.method) {
    case 'lmp':
      return m.date;
    case 'edd':
      return addDays(m.date, -PREGNANCY_DAYS);
    case 'ultrasound':
      return addDays(m.date, -(clamp(Math.floor(m.weeks), 0, 42) * 7 + clamp(Math.floor(m.days), 0, 6)));
    case 'ivf':
      return addDays(m.date, -(14 + m.embryoDay));
  }
}
