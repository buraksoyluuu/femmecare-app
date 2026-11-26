import { WEEKS } from './pregnancy';

/**
 * FR2/A1/A2 hafta ve ay rehberi. İçerik hafta aralıklarına göre gruplanır (i18n: tools.week.stage.<id>).
 * ⚕️ Metinler genel bilgilendirmedir; yayından önce jinekolog onayı gerekir.
 */
export const STAGES = [
  { id: 's1', from: 4, to: 7 },
  { id: 's2', from: 8, to: 10 },
  { id: 's3', from: 11, to: 13 },
  { id: 's4', from: 14, to: 17 },
  { id: 's5', from: 18, to: 21 },
  { id: 's6', from: 22, to: 25 },
  { id: 's7', from: 26, to: 29 },
  { id: 's8', from: 30, to: 33 },
  { id: 's9', from: 34, to: 37 },
  { id: 's10', from: 38, to: 40 },
] as const;

export const MIN_WEEK = 4;
export const MAX_WEEK = 40;

export const clampWeek = (w: number) => Math.min(MAX_WEEK, Math.max(MIN_WEEK, Math.round(w)));

export function stageFor(week: number) {
  const w = clampWeek(week);
  return STAGES.find((s) => w >= s.from && w <= s.to) ?? STAGES[STAGES.length - 1];
}

export const trimesterOf = (week: number) => (week < 14 ? 1 : week < 28 ? 2 : 3);

/** A1: 10 ay × 4 hafta (1. ay = 1–4. hafta). */
export const MONTHS = Array.from({ length: 10 }, (_, i) => ({ month: i + 1, from: i * 4 + 1, to: i * 4 + 4 }));

export const monthOf = (week: number) => Math.min(10, Math.max(1, Math.ceil(week / 4)));

/** FR3 koleksiyon: açılmış / sıradaki / kilitli. */
export function collection(currentWeek: number, daysIntoWeek: number) {
  return Object.keys(WEEKS)
    .map(Number)
    .sort((a, b) => a - b)
    .map((w) => ({
      week: w,
      ...WEEKS[w],
      state: w <= currentWeek ? ('open' as const) : w === currentWeek + 1 ? ('next' as const) : ('locked' as const),
      daysLeft: w === currentWeek + 1 ? Math.max(1, 7 - daysIntoWeek) : null,
    }));
}

/** Kegel (X2): 3 set × 10 tekrar, 5 sn kasıl / 5 sn bırak. Saf durum makinesi — test edilebilir. */
export const KEGEL = { sets: 3, reps: 10, squeeze: 5, release: 5, restBetweenSets: 30 } as const;

export type KegelState = { set: number; rep: number; phase: 'squeeze' | 'release' | 'rest' | 'done'; left: number; elapsed: number };

export const kegelStart = (): KegelState => ({ set: 1, rep: 1, phase: 'squeeze', left: KEGEL.squeeze, elapsed: 0 });

export function kegelTick(s: KegelState): KegelState {
  if (s.phase === 'done') return s;
  const elapsed = s.elapsed + 1;
  if (s.left > 1) return { ...s, left: s.left - 1, elapsed };
  if (s.phase === 'squeeze') return { ...s, phase: 'release', left: KEGEL.release, elapsed };
  if (s.phase === 'release') {
    if (s.rep < KEGEL.reps) return { ...s, rep: s.rep + 1, phase: 'squeeze', left: KEGEL.squeeze, elapsed };
    if (s.set < KEGEL.sets) return { ...s, phase: 'rest', left: KEGEL.restBetweenSets, elapsed };
    return { ...s, phase: 'done', left: 0, elapsed };
  }
  // rest → sonraki set
  return { set: s.set + 1, rep: 1, phase: 'squeeze', left: KEGEL.squeeze, elapsed };
}

/**
 * FR2 "Karşılaştır" teması: meyve (varsayılan, WEEKS) / sebze / hayvan. Haftalar boy aralığına göre gruplanır.
 * ⚕️ Yaklaşık benzetmelerdir; tıbbi ölçü değildir.
 */
export type CompareTheme = 'fruit' | 'veg' | 'animal';

const band = (ranges: [number, number, string, string][]) => (week: number) => {
  const w = clampWeek(week);
  const r = ranges.find(([a, b]) => w >= a && w <= b) ?? ranges[ranges.length - 1];
  return { key: r[2], emoji: r[3] };
};

export const vegFor = band([
  [4, 5, 'mustardSeed', '🌱'], [6, 7, 'pea', '🫛'], [8, 8, 'broadBean', '🫘'], [9, 9, 'olive', '🫒'],
  [10, 11, 'garlic', '🧄'], [12, 12, 'mushroom', '🍄'], [13, 14, 'chili', '🌶️'], [15, 16, 'tomato', '🍅'],
  [17, 17, 'onion', '🧅'], [18, 19, 'potato', '🥔'], [20, 22, 'carrot', '🥕'], [23, 25, 'corn', '🌽'],
  [26, 27, 'broccoli', '🥦'], [28, 30, 'eggplant', '🍆'], [31, 33, 'lettuce', '🥬'], [34, 40, 'pumpkin', '🎃'],
]);

export const animalFor = band([
  [4, 5, 'ant', '🐜'], [6, 7, 'ladybug', '🐞'], [8, 9, 'bee', '🐝'], [10, 11, 'snail', '🐌'],
  [12, 15, 'hamster', '🐹'], [16, 19, 'chick', '🐥'], [20, 23, 'hedgehog', '🦔'], [24, 27, 'squirrel', '🐿️'],
  [28, 31, 'rabbit', '🐇'], [32, 36, 'cat', '🐈'], [37, 40, 'puppy', '🐕'],
]);

/** A2 "Bu hafta yapılacaklar": her evre için 3 madde (i18n: tools.week.todo.<stage>.<0..2>). ⚕️ */
export const TODO_COUNT = 3;
