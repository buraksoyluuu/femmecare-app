/**
 * Kişiye özel hatırlatmalar (Figma bölüm 23: NT1–NT10) — yerel planlayıcı.
 * Saf fonksiyon: hangi bildirimin ne zaman gideceğini hesaplar; zamanlama ayrı modülde.
 */
import { cycleStats, effectiveSettings, type CycleSettings, type Period } from '@/features/cycle/calendar';
import { predictNext } from '@/features/cycle/predict';
import { addDays, daysBetween, parseISODate, toISODate, type Mode } from '@/features/onboarding/model';
import type { NotifSlot } from '@/types/database';

export const SLOT_HOUR: Record<NotifSlot, number> = { morning: 9, noon: 13, evening: 20 };

export type PlannedNotification = {
  id: string;
  at: Date;
  key: string; // i18n anahtarı: notif.<key>.title / .body
  params?: Record<string, string | number>;
  deeplink: string;
};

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
  return [...modePlan(i), ...appts].sort((a, b) => a.at.getTime() - b.at.getTime());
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
    const p = predictNext({ lastPeriodStart: stats.lastStart, cycleLength: s.cycleLength, periodLength: s.periodLength, regularity: s.regularity }, i.now);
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
      push({ id: `periodDay-${startIso}`, at: at(start, hour), key: 'periodToday', deeplink: `/log/${startIso}` });
      if (i.mode === 'ttc') {
        const fertileFrom = addDays(p.fertileFrom, c * s.cycleLength);
        push({ id: `fertile-${toISODate(fertileFrom)}`, at: at(addDays(fertileFrom, -1), hour), key: 'fertileTomorrow', deeplink: '/(tabs)/calendar' });
        const ovu = addDays(p.ovulation, c * s.cycleLength);
        push({ id: `ovulation-${toISODate(ovu)}`, at: at(ovu, hour), key: 'ovulationToday', deeplink: '/(tabs)/calendar' });
      }
    }
    return out.sort((a, b) => a.at.getTime() - b.at.getTime());
  }

  if (i.mode === 'pregnancy' && i.pregnancyLmp) {
    // Her pazartesi 09:00 (OB-AKIŞ: N11 önizleme).
    const lmp = parseISODate(i.pregnancyLmp);
    let d = addDays(i.now, (8 - i.now.getDay()) % 7 || 7);
    for (let k = 0; k < 6; k++, d = addDays(d, 7)) {
      const week = Math.floor(daysBetween(lmp, d) / 7);
      if (week > 42) break;
      push({ id: `week-${toISODate(d)}`, at: at(d, 9), key: 'pregnancyWeek', params: { week }, deeplink: '/(tabs)/today' });
    }
    return out;
  }

  if (i.mode === 'perimenopause') {
    for (let k = 1; k <= 14; k++) push({ id: `checkin-${k}`, at: at(addDays(i.now, k), hour), key: 'periCheckin', deeplink: '/(tabs)/today' });
  }
  return out;
}
