import { addDays, parseISODate, type Regularity } from '@/features/onboarding/model';

/**
 * Döngü tahmini — İLK SÜRÜM.
 * ⚕️ Aralık genişlikleri ve doğurganlık penceresi jinekolog onayı bekliyor (Figma PC1–PC3).
 * Değerler tek yerde tutulur, onaydan sonra yalnızca burası değişir.
 */
export const PREDICTION_RULES = {
  approved: false,
  /** Düzensiz/PCOS'ta sonraki regl tahmini ± gün. */
  rangeHalfWidth: { regular: 0, unsure: 0, irregular: 3, pcos: 7 } satisfies Record<Regularity, number>,
  /** Yumurtlama: sonraki regl başlangıcından 14 gün önce (luteal faz varsayımı). */
  lutealDays: 14,
  /** Doğurgan pencere: yumurtlamadan 5 gün önce → 1 gün sonra. */
  fertileBefore: 5,
  fertileAfter: 1,
};

export type CycleInput = {
  lastPeriodStart: string | null;
  cycleLength: number;
  periodLength: number;
  regularity: Regularity;
  /** Kayıtlardaki döngü değişkenliğinden öğrenilmiş ± gün (yoksa kural tablosu). */
  rangeHalf?: number;
};

/**
 * Kayıtlı döngü uzunluklarının değişkenliğinden tahmin aralığı (± gün).
 * En az 3 döngü yoksa null (kural tablosu kullanılır). Düzensizde aralık başlangıç değerinden
 * genişlemez, ama kayıtlar tutarlıysa daralır; düzenli/emin değilde değişkenlik yüksekse açılır.
 */
export function learnedRangeHalf(lengths: number[], regularity: Regularity): number | null {
  const xs = lengths.filter((d) => d >= 15 && d <= 90).slice(-6);
  if (xs.length < 3) return null;
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
  const learned = Math.min(7, Math.ceil(sd));
  const base = PREDICTION_RULES.rangeHalfWidth[regularity];
  if (base > 0) return Math.max(1, Math.min(base, learned));
  return learned <= 2 ? 0 : Math.min(5, learned);
}

export type Prediction =
  | { kind: 'none' }
  | {
      kind: 'single' | 'range';
      nextPeriod: Date;
      nextPeriodFrom: Date;
      nextPeriodTo: Date;
      ovulation: Date;
      fertileFrom: Date;
      fertileTo: Date;
    };

/** Bugünden sonraki ilk regl başlangıcını tahmin eder. */
export function predictNext(input: CycleInput, today: Date): Prediction {
  if (!input.lastPeriodStart) return { kind: 'none' };
  const last = parseISODate(input.lastPeriodStart);
  let next = addDays(last, input.cycleLength);
  while (next < today) next = addDays(next, input.cycleLength);

  const half = input.rangeHalf ?? PREDICTION_RULES.rangeHalfWidth[input.regularity];
  const ovulation = addDays(next, -PREDICTION_RULES.lutealDays);
  return {
    kind: half > 0 ? 'range' : 'single',
    nextPeriod: next,
    nextPeriodFrom: addDays(next, -half),
    nextPeriodTo: addDays(next, half),
    ovulation,
    fertileFrom: addDays(ovulation, -PREDICTION_RULES.fertileBefore),
    fertileTo: addDays(ovulation, PREDICTION_RULES.fertileAfter),
  };
}
