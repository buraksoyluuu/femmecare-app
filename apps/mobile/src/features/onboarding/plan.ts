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
    const weeks = a.lmpDate ? Math.floor(daysBetween(parseISODate(a.lmpDate), today) / 7) : (a.gestationWeeks ?? 0);
    first = { key: 'ob.plan.pregnancy', params: { week: weeks } };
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
  } else {
    const top = PRIORITY.find((s) => a.favoriteSymptoms.includes(s));
    second = top ? { key: `ob.plan.symptom.${top}` } : { key: 'ob.plan.default' };
  }
  return [first, second];
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
