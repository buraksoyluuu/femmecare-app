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
