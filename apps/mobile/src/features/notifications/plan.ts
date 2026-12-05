/**
 * Kişiye özel hatırlatmalar (Figma bölüm 23: NT1–NT10) — yerel planlayıcı.
 * Saf fonksiyon: hangi bildirimin ne zaman gideceğini hesaplar; zamanlama ayrı modülde.
 */
import { cycleStats, effectiveSettings, type CycleSettings, type Period } from '@/features/cycle/calendar';
import { predictNext } from '@/features/cycle/predict';
import { addDays, daysBetween, parseISODate, toISODate, type Mode } from '@/features/onboarding/model';
import { PERI_TIMES, type PeriReminders } from '@/features/tools/periReminders';
import { WEEKS } from '@/features/tools/pregnancy';
import type { NotifSlot } from '@/types/database';

export const SLOT_HOUR: Record<NotifSlot, number> = { morning: 9, noon: 13, evening: 20 };

export type PlannedNotification = {
  id: string;
  at: Date;
  key: string; // i18n anahtarı: notif.<key>.title / .body
  params?: Record<string, string | number>;
  deeplink: string;
  /** NT3: kilit ekranında içerik gizli gelir (doğurgan günler her zaman). */
  private?: boolean;
  /** NT4: eylemli bildirim kategorisi. */
  category?: 'periodStart';
};

/** NT5: kullanıcının ayrı ayrı kapatabildiği türler (profiles.notif_muted). */
export const NOTIF_TYPES = ['periodSoon', 'periodToday', 'late', 'pms', 'fertile', 'streak', 'pregnancyWeek', 'periCheckin'] as const;
export type NotifType = (typeof NOTIF_TYPES)[number];
const TYPE_OF: Record<string, NotifType> = {
  periodSoon: 'periodSoon', periodToday: 'periodToday', markPeriod: 'periodToday', late: 'late', pms: 'pms',
  fertileTomorrow: 'fertile', ovulationToday: 'fertile', streak: 'streak', pregnancyWeek: 'pregnancyWeek', periCheckin: 'periCheckin',
};
/** Günde en fazla 3 bildirim (randevular hariç). */
export const DAILY_CAP = 3;
export const STREAK_HOUR = 20;
export const STREAK_MIN = 30;

export type PlanInput = {
  enabled: boolean;
  mode: Mode;
  slot: NotifSlot;
  leadDays: number;
  periods: Period[];
  settings: CycleSettings;
  pregnancyLmp: string | null;
  now: Date;
  /** Randevu hatırlatmaları (mod bağımsız). */
  appointments?: { id: string; starts_at: string; title: string; remind_min: number }[];
  muted?: string[];
  private?: boolean;
  /** Bugün kayıt var mı (seri hatırlatması bugün gönderilmez). */
  loggedToday?: boolean;
  /** PM6 perimenopoz araç hatırlatıcıları (kullanıcının açtığı araçlar; günlük sınıra dahil değil). */
  periReminders?: PeriReminders;
};

const at = (day: Date, hour: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0);

/** Ufuk: iOS en fazla 64 bekleyen bildirime izin verir; 30'un altında tutuyoruz. */
export const HORIZON_DAYS = 45;

export function planNotifications(i: PlanInput): PlannedNotification[] {
  if (!i.enabled) return [];
  const appts: PlannedNotification[] = (i.appointments ?? [])
    .filter((a) => a.remind_min > 0)
    .map((a) => ({
      id: `appt-${a.id}`,
      at: new Date(new Date(a.starts_at).getTime() - a.remind_min * 60_000),
      key: 'appointment',
      params: { title: a.title, time: new Date(a.starts_at).toTimeString().slice(0, 5) },
      deeplink: '/tools/appointments',
    }))
    .filter((n) => n.at > i.now && n.at <= addDays(i.now, HORIZON_DAYS));
  const muted = new Set(i.muted ?? []);
  const perDay = new Map<string, number>();
  const mode = [...modePlan(i), ...streakPlan(i)]
    .filter((n) => !muted.has(TYPE_OF[n.key] ?? n.key))
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .filter((n) => {
      const d = toISODate(n.at);
      const c = perDay.get(d) ?? 0;
      if (c >= DAILY_CAP) return false;
      perDay.set(d, c + 1);
      return true;
    })
    .map((n) => ({ ...n, private: n.private || !!i.private }));
  const tools = periToolPlan(i).map((n) => ({ ...n, private: n.private || !!i.private }));
  return [...mode, ...appts, ...tools].sort((a, b) => a.at.getTime() - b.at.getTime());
}

/** PM4/PM6: sabah uyku kontrolü 08:00, akşam belirti 21:00, su (2 saatte bir 10–20), haftalık özet pazar 19:00. */
export function periToolPlan(i: PlanInput): PlannedNotification[] {
  const r = i.periReminders;
  if (i.mode !== 'perimenopause' || !r) return [];
  const out: PlannedNotification[] = [];
  const add = (n: PlannedNotification) => n.at > i.now && out.push(n);
  for (let k = 0; k < 10; k++) {
    const d = addDays(i.now, k);
    if (r.morning) add({ id: `peri-morning-${toISODate(d)}`, at: at(d, PERI_TIMES.morning), key: 'periMorning', deeplink: '/(tabs)/today?morning=1' });
    if (r.evening) add({ id: `peri-evening-${toISODate(d)}`, at: at(d, PERI_TIMES.evening), key: 'periEvening', deeplink: `/log/${toISODate(d)}` });
    if (r.water && k < 2) {
      for (let h = PERI_TIMES.waterFrom; h <= PERI_TIMES.waterTo; h += PERI_TIMES.waterEvery) add({ id: `water-${toISODate(d)}-${h}`, at: at(d, h), key: 'water', deeplink: '/(tabs)/today' });
    }
  }
  if (r.weekly) {
    let d = addDays(i.now, (7 - i.now.getDay() + PERI_TIMES.weeklyDay) % 7);
    for (let w = 0; w < 4; w++, d = addDays(d, 7)) add({ id: `peri-weekly-${toISODate(d)}`, at: at(d, PERI_TIMES.weeklyHour), key: 'periWeekly', deeplink: '/tools/peri' });
  }
  return out;
}

/** LW5: seri hatırlatması 20:30 — yalnızca o gün kayıt yoksa (bugün kayıt varsa yarından başlar). */
function streakPlan(i: PlanInput): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  for (let k = i.loggedToday ? 1 : 0; k <= 6; k++) {
    const d = addDays(i.now, k);
    const when = new Date(d.getFullYear(), d.getMonth(), d.getDate(), STREAK_HOUR, STREAK_MIN, 0);
    if (when > i.now) out.push({ id: `streak-${toISODate(d)}`, at: when, key: 'streak', deeplink: '/(tabs)/today' });
  }
  return out;
}

function modePlan(i: PlanInput): PlannedNotification[] {
  const out: PlannedNotification[] = [];
  const hour = SLOT_HOUR[i.slot];
  const horizon = addDays(i.now, HORIZON_DAYS);
  const push = (n: PlannedNotification) => {
    if (n.at > i.now && n.at <= horizon) out.push(n);
  };

  if (i.mode === 'cycle' || i.mode === 'ttc') {
    const stats = cycleStats(i.periods);
    const s = effectiveSettings(stats, i.settings);
    const p = predictNext({ lastPeriodStart: stats.lastStart, cycleLength: s.cycleLength, periodLength: s.periodLength, regularity: s.regularity, rangeHalf: s.rangeHalf }, i.now);
    if (p.kind === 'none') {
      // Kayıt yoksa haftalık hafif hatırlatma: "Son reglini işaretle".
      for (let w = 1; w <= 2; w++) push({ id: `mark-${w}`, at: at(addDays(i.now, w * 7), hour), key: 'markPeriod', deeplink: '/(tabs)/calendar' });
      return out;
    }
    // İki döngü ileriye kadar.
    for (let c = 0; c < 2; c++) {
      const start = addDays(p.kind === 'range' ? p.nextPeriodFrom : p.nextPeriod, c * s.cycleLength);
      const startIso = toISODate(start);
      push({ id: `period-${startIso}`, at: at(addDays(start, -i.leadDays), hour), key: 'periodSoon', params: { n: i.leadDays }, deeplink: '/(tabs)/today' });
      push({ id: `periodDay-${startIso}`, at: at(start, 9), key: 'periodToday', deeplink: `/log/${startIso}`, category: 'periodStart' });
      push({ id: `pms-${startIso}`, at: at(addDays(start, -5), hour), key: 'pms', deeplink: '/(tabs)/relief' });
      push({ id: `late-${startIso}`, at: at(addDays(start, 3), hour), key: 'late', deeplink: '/(tabs)/today' });
      if (i.mode === 'ttc') {
        const fertileFrom = addDays(p.fertileFrom, c * s.cycleLength);
        push({ id: `fertile-${toISODate(fertileFrom)}`, at: at(addDays(fertileFrom, -1), hour), key: 'fertileTomorrow', deeplink: '/(tabs)/calendar', private: true });
        const ovu = addDays(p.ovulation, c * s.cycleLength);
        push({ id: `ovulation-${toISODate(ovu)}`, at: at(ovu, hour), key: 'ovulationToday', deeplink: '/(tabs)/calendar', private: true });
      }
    }
    return out.sort((a, b) => a.at.getTime() - b.at.getTime());
  }

  if (i.mode === 'pregnancy' && i.pregnancyLmp) {
    // FR5: yeni haftaya girildiği gün, seçilen saatte (varsayılan sabah) tek bildirim; partner kartıyla aynı içerik.
    const lmp = parseISODate(i.pregnancyLmp);
    const days = daysBetween(lmp, i.now);
    for (let k = 1; k <= 6; k++) {
      const week = Math.floor(days / 7) + k;
      if (week > 42) break;
      const d = addDays(lmp, week * 7);
      const card = WEEKS[Math.min(40, Math.max(4, week))];
      push({ id: `week-${toISODate(d)}`, at: at(d, hour), key: 'pregnancyWeek', params: { week, fruit: card.fruit }, deeplink: `/tools/week/${Math.min(40, Math.max(4, week))}` });
    }
    return out;
  }

  if (i.mode === 'perimenopause' && !i.periReminders) {
    for (let k = 1; k <= 14; k++) push({ id: `checkin-${k}`, at: at(addDays(i.now, k), hour), key: 'periCheckin', deeplink: '/(tabs)/today' });
  }
  return out;
}
