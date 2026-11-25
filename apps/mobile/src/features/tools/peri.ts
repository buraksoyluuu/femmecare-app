import { addDays, toISODate } from '@/features/onboarding/model';

/** PM: son N haftanın haftalık sıcak basması / gece terlemesi sayıları (eskiden yeniye). */
export function weeklyCounts(events: { kind: string; at: string }[], weeks: number, today = new Date()) {
  const out: { weekStart: string; hot: number; sweat: number }[] = [];
  const day = (today.getDay() + 6) % 7; // Pazartesi = 0
  const thisMonday = addDays(today, -day);
  for (let w = weeks - 1; w >= 0; w--) {
    const start = addDays(thisMonday, -7 * w);
    const end = addDays(start, 7);
    const s = toISODate(start);
    const e = toISODate(end);
    const inWeek = events.filter((x) => x.at.slice(0, 10) >= s && x.at.slice(0, 10) < e);
    out.push({ weekStart: s, hot: inWeek.filter((x) => x.kind === 'hot_flash').length, sweat: inWeek.filter((x) => x.kind === 'night_sweat').length });
  }
  return out;
}

export const TRIGGERS = ['coffee', 'alcohol', 'spicy', 'stress', 'heat', 'sleep'] as const;

/** PRO perimenopoz analizi: ortalama şiddet/süre, gece oranı, en sık tetikleyiciler. */
export function periAnalysis(events: { kind: string; at: string; intensity: number; duration_sec: number | null; trigger_tag: string | null }[]) {
  const hot = events.filter((e) => e.kind === 'hot_flash');
  const total = events.length;
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const durations = hot.map((e) => e.duration_sec).filter((x): x is number => x != null);
  const night = events.filter((e) => {
    const h = new Date(e.at).getHours();
    return h >= 22 || h < 6;
  }).length;
  const tags = new Map<string, number>();
  hot.forEach((e) => e.trigger_tag && tags.set(e.trigger_tag, (tags.get(e.trigger_tag) ?? 0) + 1));
  return {
    total,
    avgIntensity: avg(events.map((e) => e.intensity)),
    avgDurationMin: durations.length ? Math.max(1, Math.round(avg(durations) / 60)) : null,
    nightPct: total ? Math.round((night / total) * 100) : 0,
    topTriggers: [...tags.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count).slice(0, 3),
  };
}
