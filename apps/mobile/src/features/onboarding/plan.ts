import { predictNext } from '@/features/cycle/predict';

import { daysBetween, finalize, parseISODate, type Answers, type Reaction } from './model';

/**
 * OB11 plan tespitleri (OB-KURAL "Plan tespit kuralları").
 * Tespit 1: tahmin cümlesi · Tespit 2: bildirim / öncelikli belirti / varsayılan.
 */
const PRIORITY = ['cramp', 'nausea', 'hotFlash', 'sleep', 'mood'];

const PERI_MONTHS: Record<string, number> = { lt1m: 0, '1to3m': 2, '3to12m': 6, gt12m: 12 };

export function planInsights(raw: Answers, today: Date): [Reaction, Reaction] {
  const a = finalize(raw);
  let first: Reaction;

  if (a.mode === 'pregnancy') {
    const days = a.lmpDate ? daysBetween(parseISODate(a.lmpDate), today) : (a.gestationWeeks ?? 0) * 7;
    const weeks = Math.floor(days / 7);
    const due = new Date(today.getFullYear(), today.getMonth(), today.getDate() + (280 - days));
    const trimester = weeks < 14 ? 1 : weeks < 28 ? 2 : 3;
    first = { key: 'ob.plan.pregnancy', params: { week: weeks, date: iso(due), trimester } };
  } else if (a.mode === 'perimenopause') {
    first = { key: 'ob.plan.perimenopause', params: { months: PERI_MONTHS[a.lastPeriodRange ?? '3to12m'] } };
  } else {
    const p = predictNext(
      {
        lastPeriodStart: a.lastPeriodStart ?? null,
        cycleLength: a.cycleLength!,
        periodLength: a.periodLength!,
        regularity: a.regularity ?? 'unsure',
      },
      today,
    );
    if (p.kind === 'none') first = { key: 'ob.plan.noDate' };
    else if (p.kind === 'range') first = { key: 'ob.plan.range', params: { from: iso(p.nextPeriodFrom), to: iso(p.nextPeriodTo) } };
    else first = { key: 'ob.plan.single', params: { date: iso(p.nextPeriod) } };
  }

  let second: Reaction;
  if (a.notification.enabled) {
    second = a.mode === 'pregnancy' ? { key: 'ob.plan.notifyWeekly' } : { key: 'ob.plan.notify', params: { slot: a.notification.slot } };
  } else if (a.mode === 'pregnancy') {
    second = { key: 'ob.plan.pregTools' };
  } else {
    const top = PRIORITY.find((s) => a.favoriteSymptoms.includes(s));
    second = top ? { key: `ob.plan.symptom.${top}` } : { key: 'ob.plan.default' };
  }
  return [first, second];
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
