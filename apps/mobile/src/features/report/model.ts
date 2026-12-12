import { cycleRegularity, type CycleRegularity } from '@/features/cycle/predict';
import { CALENDAR_RULES, type Period } from '@/features/cycle/calendar';
import { daysBetween, parseISODate } from '@/features/onboarding/model';
import type { DailyLog } from '@/types/database';

/**
 * Döngü Raporu / Döngü Karnem (D1–D7). Saf hesap — test edilir.
 * ⚕️ "Normal aralık" eşikleri CALENDAR_RULES'tan gelir (jinekolog onayı bekliyor).
 */
export type CycleRow = {
  start: string;
  periodDays: number;
  cycleDays: number | null; // son (süren) döngüde null
  /** 15 günden kısa: veri hatası şüphesi, ortalamaya katılmaz. */
  suspect: boolean;
  heavyDays: number;
  painDays: number;
  topSymptoms: { id: string; days: number }[];
};

export type Report = {
  cycles: CycleRow[];
  avgCycle: number | null;
  avgPeriod: number | null;
  minCycle: number | null;
  maxCycle: number | null;
  variation: number | null; // en uzun - en kısa
  regular: boolean | null;
  regularity: CycleRegularity;
  topSymptoms: { id: string; days: number }[];
  loggedDays: number;
  flags: ('shortCycles' | 'longCycles' | 'longPeriods' | 'irregular' | 'heavyFlow')[];
};

const PAIN = new Set(['cramp', 'backPain', 'headache', 'migraine', 'jointPain', 'ovulationPain', 'painDuringSex']);
// Testler, ilaçlar, akıntı ve ölçümler belirti değildir (build 22: "En sık belirtiler"de "Ovulasyon testi" çıkıyordu).
const EXCLUDE = (id: string) => /^(sex|m|test|med|discharge)\./.test(id);

export function buildReport(periods: Period[], logs: DailyLog[], maxCycles: number): Report {
  const sorted = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  const rows: CycleRow[] = sorted.map((p, i) => {
    const next = sorted[i + 1];
    const end = next ? next.start : '9999-12-31';
    const inCycle = logs.filter((l) => l.log_date >= p.start && l.log_date < end);
    const counts = new Map<string, number>();
    inCycle.forEach((l) => Object.keys(l.entries ?? {}).filter((k) => !EXCLUDE(k)).forEach((k) => counts.set(k, (counts.get(k) ?? 0) + 1)));
    return {
      start: p.start,
      periodDays: daysBetween(parseISODate(p.start), parseISODate(p.end)) + 1,
      cycleDays: next ? daysBetween(parseISODate(p.start), parseISODate(next.start)) : null,
      suspect: next ? daysBetween(parseISODate(p.start), parseISODate(next.start)) < CALENDAR_RULES.validCycle.min : false,
      heavyDays: inCycle.filter((l) => l.flow === 'heavy' || l.flow === 'very_heavy').length,
      painDays: inCycle.filter((l) => Object.keys(l.entries ?? {}).some((k) => PAIN.has(k))).length,
      topSymptoms: [...counts.entries()].map(([id, days]) => ({ id, days })).sort((a, b) => b.days - a.days).slice(0, 3),
    };
  });
  const cycles = rows.slice(-maxCycles).reverse();
  const vc = CALENDAR_RULES.validCycle;
  const lengths = cycles.map((c) => c.cycleDays).filter((x): x is number => x != null && x >= vc.min && x <= vc.max);
  const avg = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
  const minCycle = lengths.length ? Math.min(...lengths) : null;
  const maxCycle = lengths.length ? Math.max(...lengths) : null;
  const variation = minCycle != null && maxCycle != null ? maxCycle - minCycle : null;

  const windowStart = cycles.length ? cycles[cycles.length - 1].start : '0000';
  const all = new Map<string, number>();
  logs.filter((l) => l.log_date >= windowStart).forEach((l) => Object.keys(l.entries ?? {}).filter((k) => !EXCLUDE(k)).forEach((k) => all.set(k, (all.get(k) ?? 0) + 1)));

  const r = CALENDAR_RULES.normal;
  const flags: Report['flags'] = [];
  if (lengths.some((l) => l < r.cycleMin)) flags.push('shortCycles');
  if (lengths.some((l) => l > r.cycleMax)) flags.push('longCycles');
  if (cycles.some((c) => c.periodDays > r.periodMax)) flags.push('longPeriods');
  const regularity = cycleRegularity([...lengths].reverse());
  if (regularity === 'variable' && !flags.includes('irregular')) flags.push('irregular');
  if (cycles.some((c) => c.heavyDays >= 3)) flags.push('heavyFlow');

  return {
    cycles,
    avgCycle: avg(lengths),
    avgPeriod: avg(cycles.map((c) => c.periodDays)),
    minCycle,
    maxCycle,
    variation,
    regular: regularity === 'insufficient' ? null : regularity === 'regular',
    regularity,
    topSymptoms: [...all.entries()].map(([id, days]) => ({ id, days })).sort((a, b) => b.days - a.days).slice(0, 6),
    loggedDays: logs.filter((l) => l.log_date >= windowStart).length,
    flags,
  };
}

export const FREE_CYCLES = 3;
export const PRO_CYCLES = 12;

/**
 * D2/D3: son tamamlanan döngünün özeti. Yeni regl son `withinDays` gün içinde başladıysa döner
 * (Bugün'de "Döngün tamamlandı" kartı ve özet hikayesi için).
 */
export function completedCycle(periods: Period[], logs: DailyLog[], today: Date, withinDays = 4) {
  const sorted = [...periods].sort((a, b) => a.start.localeCompare(b.start));
  if (sorted.length < 2) return null;
  const last = sorted[sorted.length - 1];
  const since = daysBetween(parseISODate(last.start), today);
  if (since < 0 || since > withinDays) return null;
  const r = buildReport(sorted, logs, 6);
  const done = r.cycles.find((c) => c.cycleDays != null);
  if (!done || done.cycleDays == null) return null;
  const n = CALENDAR_RULES.normal;
  const cycleOk = done.cycleDays >= n.cycleMin && done.cycleDays <= n.cycleMax;
  const periodOk = done.periodDays <= n.periodMax;
  return {
    start: done.start,
    nextStart: last.start,
    cycleDays: done.cycleDays,
    periodDays: done.periodDays,
    cycleOk,
    periodOk,
    // Madde 5: tek döngü normal olsa bile ardışık fark >7 gün ya da aralık dışı döngü varsa "normal" deme.
    allNormal: cycleOk && periodOk && done.heavyDays < 3 && cycleRegularity(r.cycles.map((c) => c.cycleDays).filter((x): x is number => x != null).reverse()) !== 'variable',
    variable: cycleRegularity(r.cycles.map((c) => c.cycleDays).filter((x): x is number => x != null).reverse()) === 'variable',
    topSymptom: done.topSymptoms[0]?.id ?? null,
    loggedDays: logs.filter((l) => l.log_date >= done.start && l.log_date < last.start).length,
  };
}
