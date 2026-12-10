import { cycleDayInfo, type Period, type Phase } from '@/features/cycle/calendar';
import { addDays, daysBetween, parseISODate, toISODate } from '@/features/onboarding/model';
import type { DailyLog, TrackingMode } from '@/types/database';

/**
 * Luna içgörü kartı (I1–I5). Kural tabanlı, cihazda hesaplanır; veri sunucuya gitmez.
 * ⚕️ Metinler genel bilgilendirmedir; ifadeler jinekolog onayına tabidir.
 */
export type Insight =
  | { kind: 'phase'; phase: Phase }
  | { kind: 'pattern'; symptom: string; cycleDay: number; cycles: number }
  | { kind: 'streak'; days: number }
  | { kind: 'logNudge'; mode?: string }
  | { kind: 'pregnancyWeek'; week: number }
  | { kind: 'periTrend'; symptom: string; count: number }
  // PRO içgörüleri (B-15): yalnızca PRO'da gösterilir.
  | { kind: 'cycleRange'; min: number; max: number; avg: number; cycles: number }
  | { kind: 'topSymptom'; symptom: string; days: number }
  | { kind: 'moodBalance'; good: number; low: number };

export const PRO_KINDS: Insight['kind'][] = ['pattern', 'cycleRange', 'topSymptom', 'moodBalance'];
const GOOD_MOODS = ['mood.happy', 'mood.calm', 'mood.energetic'];
const LOW_MOODS = ['mood.sad', 'mood.anxious', 'mood.irritable', 'mood.stressed', 'mood.unmotivated'];
const NOT_SYMPTOM = (k: string) => /^(mood|sex|discharge|test|med|m)\./.test(k) || k.startsWith('flow') || k === 'sleptWell';

export const PATTERN_MIN_CYCLES = 2;

/** I2: son döngülerde aynı döngü gününe (±1) denk gelen belirti — yarın/bugün için önceden haber verir. */
export function findPatterns(periods: Period[], logs: DailyLog[], todayCycleDay: number, lookAhead = 1): { symptom: string; cycleDay: number; cycles: number }[] {
  const starts = [...periods].map((p) => p.start).sort();
  if (starts.length < 3) return [];
  const recent = starts.slice(-4, -1); // tamamlanmış son 3 döngü
  const hits = new Map<string, Set<string>>();
  for (const s of recent) {
    for (let d = todayCycleDay - 1; d <= todayCycleDay + lookAhead; d++) {
      const date = toISODate(addDays(parseISODate(s), d - 1));
      const log = logs.find((l) => l.log_date === date);
      Object.keys(log?.entries ?? {})
        .filter((k) => !k.startsWith('sex.') && !k.startsWith('m.') && !k.startsWith('mood.calm') && !k.startsWith('mood.happy') && !k.startsWith('discharge.'))
        .forEach((k) => {
          if (!hits.has(k)) hits.set(k, new Set());
          hits.get(k)!.add(s);
        });
    }
  }
  return [...hits.entries()]
    .filter(([, set]) => set.size >= PATTERN_MIN_CYCLES)
    .map(([symptom, set]) => ({ symptom, cycleDay: todayCycleDay, cycles: set.size }))
    .sort((a, b) => b.cycles - a.cycles);
}

export function streak(logs: DailyLog[], today: Date): number {
  const set = new Set(logs.map((l) => l.log_date));
  let n = 0;
  for (let d = today; set.has(toISODate(d)); d = addDays(d, -1)) n++;
  return n;
}

export function insightsFor(o: {
  mode: TrackingMode;
  periods: Period[];
  logs: DailyLog[];
  cycleLength: number;
  today: Date;
  pregnancyLmp?: string | null;
}): Insight[] {
  const out: Insight[] = [];
  const iso = toISODate(o.today);
  if (o.mode === 'pregnancy' && o.pregnancyLmp) {
    out.push({ kind: 'pregnancyWeek', week: Math.floor(daysBetween(parseISODate(o.pregnancyLmp), o.today) / 7) });
  }
  if (o.mode === 'cycle' || o.mode === 'ttc') {
    const info = cycleDayInfo(iso, o.periods, o.cycleLength);
    if (info) {
      const pat = findPatterns(o.periods, o.logs, info.cycleDay)[0];
      if (pat) out.push({ kind: 'pattern', ...pat });
      out.push({ kind: 'phase', phase: info.phase });
    }
  }
  if (o.mode === 'perimenopause') {
    const since = toISODate(addDays(o.today, -7));
    const week = o.logs.filter((l) => l.log_date > since);
    const hot = week.filter((l) => l.entries?.hotFlash).length;
    if (hot >= 3) out.push({ kind: 'periTrend', symptom: 'hotFlash', count: hot });
  }
  // PRO: son tamamlanmış döngülerin uzunluk aralığı (en az 3 döngü).
  if (o.mode === 'cycle' || o.mode === 'ttc') {
    const starts = [...o.periods].map((p) => p.start).sort().slice(-7);
    const lens = starts.slice(1).map((st, k) => daysBetween(parseISODate(starts[k]), parseISODate(st))).filter((n) => n >= 15 && n <= 60);
    if (lens.length >= 3) {
      out.push({ kind: 'cycleRange', min: Math.min(...lens), max: Math.max(...lens), avg: Math.round(lens.reduce((a, b) => a + b, 0) / lens.length), cycles: lens.length });
    }
  }
  // PRO: son 30 günün en sık belirtisi ve ruh hali dengesi.
  const since30 = toISODate(addDays(o.today, -30));
  const recent = o.logs.filter((l) => l.log_date > since30);
  const counts = new Map<string, number>();
  for (const l of recent) for (const k of Object.keys(l.entries ?? {})) if (!NOT_SYMPTOM(k)) counts.set(k, (counts.get(k) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] >= 3) out.push({ kind: 'topSymptom', symptom: top[0], days: top[1] });
  const since14 = toISODate(addDays(o.today, -14));
  const moodLogs = o.logs.filter((l) => l.log_date > since14);
  const good = moodLogs.filter((l) => Object.keys(l.entries ?? {}).some((k) => GOOD_MOODS.includes(k))).length;
  const low = moodLogs.filter((l) => Object.keys(l.entries ?? {}).some((k) => LOW_MOODS.includes(k))).length;
  if (good + low >= 4) out.push({ kind: 'moodBalance', good, low });

  const s = streak(o.logs, o.today);
  if (s >= 3) out.push({ kind: 'streak', days: s });
  else if (!o.logs.some((l) => l.log_date === iso)) out.push({ kind: 'logNudge', mode: o.mode });
  return out;
}
