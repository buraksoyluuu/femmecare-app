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
  | { kind: 'periTrend'; symptom: string; count: number };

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
        .filter((k) => !k.startsWith('sex.') && !k.startsWith('mood.calm') && !k.startsWith('mood.happy') && !k.startsWith('discharge.'))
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
  const s = streak(o.logs, o.today);
  if (s >= 3) out.push({ kind: 'streak', days: s });
  else if (!o.logs.some((l) => l.log_date === iso)) out.push({ kind: 'logNudge', mode: o.mode });
  return out;
}
