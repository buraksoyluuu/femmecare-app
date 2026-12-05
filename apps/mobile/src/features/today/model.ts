/**
 * Bugün ekranı (Figma S1 "Bugün · Story şeridi", 124:1250) — durum hesabı.
 * ⚕️ Gebe kalma ihtimali seviyeleri ve gecikme eşiği jinekolog onayına tabidir.
 */
import { cycleDayInfo, cycleStats, effectiveSettings, type CycleSettings, type Period, type Phase } from '@/features/cycle/calendar';
import { predictNext } from '@/features/cycle/predict';
import { daysBetween, parseISODate, PREGNANCY_DAYS, toISODate, type Mode } from '@/features/onboarding/model';

export type Fertility = 'low' | 'medium' | 'high';

export type Hero =
  | { kind: 'noData' }
  | { kind: 'period'; periodDay: number; cycleDay: number; phase: Phase; progress: number; nextPeriod: string | null }
  | { kind: 'countdown'; daysLeft: number; nextPeriod: string; cycleDay: number; phase: Phase; progress: number; fertility: Fertility; range: [string, string] | null }
  | { kind: 'late'; daysLate: number; cycleDay: number }
  | { kind: 'pregnancy'; week: number; day: number; daysToDue: number; dueDate: string }
  | { kind: 'perimenopause'; daysSince: number | null };

export const TODAY_RULES = { approved: false, lateAfterDays: 1 };

export function heroFor(args: {
  mode: Mode;
  periods: Period[];
  profile: CycleSettings;
  pregnancyLmp: string | null;
  today: Date;
}): Hero {
  const { mode, periods, profile, today } = args;
  const todayIso = toISODate(today);

  if (mode === 'pregnancy') {
    if (!args.pregnancyLmp) return { kind: 'noData' };
    const lmp = parseISODate(args.pregnancyLmp);
    const d = daysBetween(lmp, today);
    const due = new Date(lmp.getFullYear(), lmp.getMonth(), lmp.getDate() + PREGNANCY_DAYS);
    return { kind: 'pregnancy', week: Math.floor(d / 7), day: d % 7, daysToDue: Math.max(0, daysBetween(today, due)), dueDate: toISODate(due) };
  }

  const last = [...periods].sort((a, b) => a.start.localeCompare(b.start)).pop();

  if (mode === 'perimenopause') {
    return { kind: 'perimenopause', daysSince: last ? daysBetween(parseISODate(last.start), today) : null };
  }

  if (!last) return { kind: 'noData' };
  const s = effectiveSettings(cycleStats(periods), profile);
  const info = cycleDayInfo(todayIso, periods, s.cycleLength);
  if (!info) return { kind: 'noData' };
  const progress = Math.min(100, Math.round((info.cycleDay / s.cycleLength) * 100));

  if (todayIso >= last.start && todayIso <= last.end) {
    const p = predictNext({ lastPeriodStart: last.start, cycleLength: s.cycleLength, periodLength: s.periodLength, regularity: s.regularity, rangeHalf: s.rangeHalf }, today);
    return {
      kind: 'period',
      periodDay: daysBetween(parseISODate(last.start), today) + 1,
      cycleDay: info.cycleDay,
      phase: info.phase,
      progress,
      nextPeriod: p.kind === 'none' ? null : toISODate(p.nextPeriod),
    };
  }

  // Beklenen başlangıç geçtiyse gecikme (tahmin bir sonraki döngüye kaydırılmaz).
  const expected = new Date(parseISODate(last.start).getTime());
  expected.setDate(expected.getDate() + s.cycleLength);
  const late = daysBetween(expected, today);
  if (late >= TODAY_RULES.lateAfterDays) return { kind: 'late', daysLate: late, cycleDay: info.cycleDay };

  const p = predictNext({ lastPeriodStart: last.start, cycleLength: s.cycleLength, periodLength: s.periodLength, regularity: s.regularity, rangeHalf: s.rangeHalf }, today);
  if (p.kind === 'none') return { kind: 'noData' };
  const fertility: Fertility =
    Math.abs(daysBetween(p.ovulation, today)) <= 1 ? 'high' : today >= p.fertileFrom && today <= p.fertileTo ? 'medium' : 'low';
  return {
    kind: 'countdown',
    daysLeft: daysBetween(today, p.nextPeriod),
    nextPeriod: toISODate(p.nextPeriod),
    cycleDay: info.cycleDay,
    phase: info.phase,
    progress,
    fertility,
    range: p.kind === 'range' ? [toISODate(p.nextPeriodFrom), toISODate(p.nextPeriodTo)] : null,
  };
}

/** "Bugün Nasıl Hissediyorsun?" hızlı kayıt öğeleri (moda göre). */
export const QUICK_ITEMS: Record<Mode, { id: string; emoji: string }[]> = {
  cycle: [
    { id: 'mood.energetic', emoji: '⚡' },
    { id: 'mood.sensitive', emoji: '🥺' },
    { id: 'cramp', emoji: '🩸' },
    { id: 'fatigue', emoji: '😴' },
  ],
  ttc: [
    { id: 'mood.energetic', emoji: '⚡' },
    { id: 'ovulationPain', emoji: '🎯' },
    { id: 'cramp', emoji: '🩸' },
    { id: 'fatigue', emoji: '😴' },
  ],
  pregnancy: [
    { id: 'preg.nausea', emoji: '🤢' },
    { id: 'preg.fatigue', emoji: '🥱' },
    { id: 'preg.backPain', emoji: '🦴' },
    { id: 'mood.sensitive', emoji: '🥺' },
  ],
  perimenopause: [
    { id: 'hotFlash', emoji: '🔥' },
    { id: 'nightSweats', emoji: '💦' },
    { id: 'sleep', emoji: '🌙' },
    { id: 'mood.irritable', emoji: '😠' },
  ],
};

/** Story şeridi kategorileri (S1). İçerik sistemi (S2–S10) sonraki aşamada. */
export const STORY_TOPICS = [
  { id: 'forYou', emoji: '✨', bg: '#EFE7FD' },
  { id: 'period101', emoji: '🩸', bg: '#FDE9EC' },
  { id: 'pms', emoji: '🌙', bg: '#E8EAFD' },
  { id: 'nutrition', emoji: '🥗', bg: '#E5F5EC' },
  { id: 'exercise', emoji: '🧘', bg: '#FFF3D6' },
  { id: 'birthPrep', emoji: '🎒', bg: '#FFF1C7' },
  { id: 'partner', emoji: '💞', bg: '#FDE9EC' },
  { id: 'sleep', emoji: '😴', bg: '#E8F1FD' },
  { id: 'hotFlash', emoji: '🔥', bg: '#FDE9EC' },
];

/** Gebelikte "Senin için" → "Bu hafta" (S6); perimenopozda → "Perimenopoz 101" (PM1). */
export const storyTopicMeta = (topic: string, mode: string) =>
  mode === 'pregnancy' && topic === 'forYou'
    ? { id: 'thisWeek', emoji: '👶', bg: '#EEE4FA' }
    : mode === 'perimenopause' && topic === 'forYou'
      ? { id: 'peri101', emoji: '🌗', bg: '#FFF1DC' }
      : STORY_TOPICS.find((x) => x.id === topic);
