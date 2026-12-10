/**
 * Madde 8: ölçümler (tansiyon, uyku süresi) daily_logs.entries içinde 'm.' önekiyle saklanır.
 * Sunucu partner paylaşımında 'm.' anahtarlarını hiçbir zaman göndermez; raporlar semptom saymaz.
 * ⚕️ Geçerli aralıklar veri girişi hatalarını ayıklamak içindir, klinik eşik değildir.
 */
const RANGES = { bpSys: [60, 250], bpDia: [30, 160], sleepH: [0, 16] } as const;
export type Measures = Partial<Record<keyof typeof RANGES, number | null>>;

export function withMeasures(entries: Record<string, number>, m: Measures): Record<string, number> {
  const out = Object.fromEntries(Object.entries(entries).filter(([k]) => !k.startsWith('m.')));
  for (const [k, v] of Object.entries(m) as [keyof typeof RANGES, number | null | undefined][]) {
    if (v == null || Number.isNaN(v)) continue;
    const [lo, hi] = RANGES[k];
    if (v >= lo && v <= hi) out[`m.${k}`] = Math.round(v * 10) / 10;
  }
  return out;
}

export const isMeasureKey = (k: string) => k.startsWith('m.');
