import { addDays, parseISODate, type Regularity } from '@/features/onboarding/model';

/**
 * Döngü tahmini.
 * ⚕️ Klinik dayanak (2026-12 içerik incelemesi):
 *  - Erişkin döngü 21–35 gün kabul edilir (ACOG); luteal faz ortalama ~14 gün (12–16).
 *  - Doğurgan pencere: yumurtlamadan 5 gün önce → 1 gün sonra (Wilcox ve ark., NEJM 1995).
 *  - Düzensiz döngüde tek tarih yerine aralık; ≥3 kayıtlı döngüde aralık gerçek değişkenlikten öğrenilir.
 *  - Tahmin doğum kontrolü için kullanılamaz (arayüzde uyarı gösterilir).
 * Uygulamada yayın öncesi bir kadın doğum uzmanının son onayı önerilir; değerler yalnızca burada değişir.
 */
export const PREDICTION_RULES = {
  approved: false, // kadın doğum uzmanı imzası gelince true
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
/**
 * Madde 5: döngü düzeni — ardışık fark >7 gün ya da 21–35 dışı döngü varsa "değişken";
 * 2'den az tamamlanmış döngüde (ve hepsi normal aralıkta) "yeterli veri yok".
 * ⚕️ Eşikler FIGO 2018 normal menstrüel parametrelerine dayanır; tanı değildir.
 */
export type CycleRegularity = 'regular' | 'variable' | 'insufficient';
export function cycleRegularity(lengths: number[]): CycleRegularity {
  const xs = lengths.filter((d) => d >= 10 && d <= 120);
  const outOfRange = xs.some((d) => d < 21 || d > 35);
  const jump = xs.slice(1).some((d, i) => Math.abs(d - xs[i]) > 7);
  if (outOfRange || jump) return 'variable';
  return xs.length >= 2 ? 'regular' : 'insufficient';
}

export function learnedRangeHalf(lengths: number[], regularity: Regularity): number | null {
  const xs = lengths.filter((d) => d >= 15 && d <= 90).slice(-6);
  if (xs.length === 0) return null;
  const base = PREDICTION_RULES.rangeHalfWidth[regularity];
  // 3'ten az tamamlanmış döngü: tek tarih verme, aralık ver (değişkense daha geniş).
  if (xs.length < 3) {
    const spread = Math.max(...xs) - Math.min(...xs);
    const variable = cycleRegularity(xs) === 'variable';
    return Math.max(base, 3, variable ? Math.min(7, Math.ceil(spread / 2)) : 0);
  }
  if (cycleRegularity(xs) === 'variable') {
    const mean0 = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd0 = Math.sqrt(xs.reduce((a, b) => a + (b - mean0) ** 2, 0) / xs.length);
    return Math.max(3, Math.min(7, Math.ceil(sd0)));
  }
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
  const learned = Math.min(7, Math.ceil(sd));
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
