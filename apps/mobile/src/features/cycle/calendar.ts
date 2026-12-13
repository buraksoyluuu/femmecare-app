/**
 * Takvim & analiz kuralları (Figma bölüm 12: T1–T14). UI'dan bağımsız, birim testli.
 * ⚕️ Uyarı eşikleri ve faz sınırları jinekolog onayına tabidir (CALENDAR_RULES).
 */
import type { DayType } from '@/components/fc/CalendarDay';
import { addDays, daysBetween, parseISODate, toISODate, type Regularity } from '@/features/onboarding/model';

import { learnedRangeHalf, predictNext, type Prediction } from './predict';

export const CALENDAR_RULES = {
  approved: false,
  /** T10: regl bu süreden uzunsa uyarı. */
  longPeriodDays: 10,
  /** T11: iki regl başlangıcı arası bundan kısaysa uyarı. */
  shortCycleDays: 21,
  /** Bu aralığın dışındaki "döngüler" veri hatası sayılır; ortalama, tahmin ve grafiğe girmez. */
  validCycle: { min: 15, max: 60 },
  /** Ortalama için kullanılan son döngü sayısı. */
  averageOver: 6,
  /** Analiz grafiğindeki döngü sayısı (T1 "Son 4 Döngü"). */
  chartCycles: 4,
  /** D rapor: "beklenen aralık" sınırları (⚕️ jinekolog onayı bekliyor). */
  normal: { cycleMin: 21, cycleMax: 35, periodMax: 7, variationMax: 7 },
};

export type Period = { start: string; end: string };

// ------------------------------------------------------------------ gün kümesi

export function daysOf(p: Period): string[] {
  const s = parseISODate(p.start);
  const n = daysBetween(s, parseISODate(p.end));
  return Array.from({ length: n + 1 }, (_, i) => toISODate(addDays(s, i)));
}

export function periodDaySet(periods: Period[]): Set<string> {
  return new Set(periods.flatMap(daysOf));
}

/** Ardışık günleri dönemlere böler (sıralı). */
export function groupDays(days: Iterable<string>): Period[] {
  const sorted = [...new Set(days)].sort();
  const out: Period[] = [];
  for (const d of sorted) {
    const last = out[out.length - 1];
    if (last && daysBetween(parseISODate(last.end), parseISODate(d)) === 1) last.end = d;
    else out.push({ start: d, end: d });
  }
  return out;
}

export const periodLength = (p: Period) => daysBetween(parseISODate(p.start), parseISODate(p.end)) + 1;

// ------------------------------------------------------------------ düzenleme

export type EditWarning =
  | { kind: 'longPeriod'; period: Period; days: number }
  | { kind: 'shortCycle'; from: string; to: string; days: number };

/** T9: gelecek gün seçilemez. */
export const isSelectable = (day: string, today: Date) => day <= toISODate(today);

/** Kaydetmeden önce gösterilecek uyarılar (T10, T11). Önce uzun regl, sonra kısa döngü. */
export function editWarnings(periods: Period[]): EditWarning[] {
  const sorted = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  const out: EditWarning[] = [];
  for (const p of sorted) {
    const len = periodLength(p);
    if (len > CALENDAR_RULES.longPeriodDays) out.push({ kind: 'longPeriod', period: p, days: len });
  }
  for (let i = 1; i < sorted.length; i++) {
    const gap = daysBetween(parseISODate(sorted[i - 1].start), parseISODate(sorted[i].start));
    if (gap < CALENDAR_RULES.shortCycleDays) out.push({ kind: 'shortCycle', from: sorted[i - 1].start, to: sorted[i].start, days: gap });
  }
  return out;
}

/** Düzenleme modunda değişiklik sayısı ("Kaydet · N değişiklik"). */
export function changeCount(before: Set<string>, after: Set<string>): number {
  let n = 0;
  for (const d of after) if (!before.has(d)) n++;
  for (const d of before) if (!after.has(d)) n++;
  return n;
}

/** Görünen ay aralığı için kaydedilecek dönemler (save_periods). Aralık dışına taşan dönemler bütün gönderilir. */
export function periodsToSave(after: Set<string>, from: string, to: string): { from: string; to: string; periods: Period[] } {
  const all = groupDays(after);
  const touched = all.filter((p) => p.start <= to && p.end >= from);
  const minFrom = touched.reduce((m, p) => (p.start < m ? p.start : m), from);
  const maxTo = touched.reduce((m, p) => (p.end > m ? p.end : m), to);
  return { from: minFrom, to: maxTo, periods: touched };
}

// ------------------------------------------------------------------ istatistik

export type Stats = {
  /** Yalnızca geçerli döngüler (validCycle aralığında). */
  cycleLengths: { start: string; days: number }[];
  /** Veri hatası şüphesi: aralık dışı döngüler (kullanıcıya düzeltme önerilir). */
  suspect: { start: string; days: number }[];
  avgCycle: number | null;
  avgPeriod: number | null;
  lastStart: string | null;
};

export function cycleStats(periods: Period[]): Stats {
  const sorted = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  const all = sorted.slice(1).map((p, i) => ({
    start: sorted[i].start,
    days: daysBetween(parseISODate(sorted[i].start), parseISODate(p.start)),
  }));
  const { min, max } = CALENDAR_RULES.validCycle;
  const cycleLengths = all.filter((c) => c.days >= min && c.days <= max);
  const suspect = all.filter((c) => c.days < min || c.days > max);
  const recent = cycleLengths.slice(-CALENDAR_RULES.averageOver);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  return {
    cycleLengths,
    suspect,
    avgCycle: avg(recent.map((c) => c.days)),
    avgPeriod: avg(sorted.slice(-CALENDAR_RULES.averageOver).map(periodLength)),
    lastStart: sorted.length ? sorted[sorted.length - 1].start : null,
  };
}

export type CycleSettings = { cycleLength: number; periodLength: number; regularity: Regularity; rangeHalf?: number };

/** Kayıtlar arttıkça profil değerlerinin yerine gerçek ortalamalar geçer (OB-METİN OB7). */
export function effectiveSettings(stats: Stats, profile: CycleSettings): CycleSettings {
  return {
    cycleLength: stats.cycleLengths.length >= 2 && stats.avgCycle ? stats.avgCycle : profile.cycleLength,
    periodLength: stats.avgPeriod ?? profile.periodLength,
    regularity: profile.regularity,
    rangeHalf: learnedRangeHalf(stats.cycleLengths.map((c) => c.days), profile.regularity) ?? undefined,
  };
}

export function predictionFor(periods: Period[], profile: CycleSettings, today: Date): Prediction {
  const stats = cycleStats(periods);
  const s = effectiveSettings(stats, profile);
  return predictNext({ lastPeriodStart: stats.lastStart, cycleLength: s.cycleLength, periodLength: s.periodLength, regularity: s.regularity, rangeHalf: s.rangeHalf }, today);
}

// ------------------------------------------------------------------ ay ızgarası

/** Pazartesi başlangıçlı ay ızgarası (T1). 5 ya da 6 hafta. */
export function monthGrid(year: number, month: number): { date: string; inMonth: boolean }[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // Pzt=0
  const start = addDays(first, -offset);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      return { date: toISODate(date), inMonth: date.getMonth() === month };
    }),
  );
}

// ------------------------------------------------------------------ gün türü

export type DayContext = {
  today: string;
  periodDays: Set<string>;
  logDays: Set<string>;
  prediction: Prediction;
  predictedPeriodLength: number;
  showFertility: boolean; // perimenopoz/gebelikte gösterilmez
};

export function predictedDays(p: Prediction, periodLen: number): { period: Set<string>; range: Set<string>; fertile: Set<string>; ovulation: string | null } {
  if (p.kind === 'none') return { period: new Set(), range: new Set(), fertile: new Set(), ovulation: null };
  // En olası regl günleri kesikli; aralık tahmininde olası başlangıç günleri (aralığın geri kalanı) soluk zeminle.
  const period = new Set<string>();
  for (let d = p.nextPeriod; d <= addDays(p.nextPeriod, periodLen - 1); d = addDays(d, 1)) period.add(toISODate(d));
  const range = new Set<string>();
  if (p.kind === 'range') for (let d = p.nextPeriodFrom; d <= p.nextPeriodTo; d = addDays(d, 1)) if (!period.has(toISODate(d))) range.add(toISODate(d));
  const fertile = new Set<string>();
  for (let d = p.fertileFrom; d <= p.fertileTo; d = addDays(d, 1)) fertile.add(toISODate(d));
  return { period, range, fertile, ovulation: toISODate(p.ovulation) };
}

/**
 * Süren regl: son regl başladıysa ve son kayıtlı gün bugün/dün ise, ortalama regl süresinin kalan günleri
 * hemen "tahmini regl" olarak işaretlenir (kullanıcı yalnızca bugünü girse de haftanın kalanı görünür).
 */
export function ongoingPeriodDays(periods: Period[], today: string, periodLen: number): Set<string> {
  const out = new Set<string>();
  const last = [...periods].filter((p) => p.start <= today).sort((a, b) => (a.start < b.start ? -1 : 1)).pop();
  if (!last || periodLen < 2) return out;
  const t = parseISODate(today);
  if (daysBetween(parseISODate(last.start), t) >= periodLen) return out; // süre dolmuş
  if (daysBetween(parseISODate(last.end), t) > 1) return out; // kayıt 2+ gün önce bitmiş → regl bitti say
  const endExpected = addDays(parseISODate(last.start), periodLen - 1);
  for (let d = addDays(t, 1); d <= endExpected; d = addDays(d, 1)) out.add(toISODate(d));
  return out;
}

export function dayType(date: string, inMonth: boolean, ctx: DayContext, predicted = predictedDays(ctx.prediction, ctx.predictedPeriodLength)): DayType {
  if (!inMonth) return 'muted';
  const isToday = date === ctx.today;
  if (ctx.periodDays.has(date)) return isToday ? 'periodToday' : 'period';
  if (isToday) return 'today';
  if (date > ctx.today && predicted.period.has(date)) return 'predicted';
  if (date > ctx.today && predicted.range.has(date)) return 'predictedRange';
  if (ctx.showFertility && date > ctx.today) {
    if (predicted.ovulation === date) return 'ovulation';
    if (predicted.fertile.has(date)) return 'fertile';
  }
  return 'normal';
}

// ------------------------------------------------------------------ faz (gün detayı)

export type Phase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

/** ⚕️ Basit faz modeli: regl günleri, yumurtlama ±1, öncesi foliküler, sonrası luteal. */
export function cycleDayInfo(date: string, periods: Period[], cycleLength: number): { cycleDay: number; phase: Phase } | null {
  const starts = periods.map((p) => p.start).filter((s) => s <= date).sort();
  const start = starts[starts.length - 1];
  if (!start) return null;
  const period = periods.find((p) => p.start === start)!;
  const cycleDay = daysBetween(parseISODate(start), parseISODate(date)) + 1;
  // predictNext ile aynı: yumurtlama = sonraki regl − 14 gün → döngünün (cycleLength − 13). günü.
  const ovuDay = cycleLength - 13;
  let phase: Phase;
  if (date <= period.end) phase = 'menstrual';
  else if (Math.abs(cycleDay - ovuDay) <= 1) phase = 'ovulation';
  else if (cycleDay < ovuDay) phase = 'follicular';
  else phase = 'luteal';
  return { cycleDay, phase };
}
