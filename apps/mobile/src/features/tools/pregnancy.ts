import { addDays, daysBetween, parseISODate, PREGNANCY_DAYS } from '@/features/onboarding/model';

/**
 * Gebelik haftası karşılaştırmaları (Figma FR6 · 37 meyve/sebze). Boy/kilo ortalama ve yaklaşıktır.
 * ⚕️ Ölçüler jinekolog onayına tabi (PO Kararı 4). Özel çizimler gelene kadar emoji yedek olarak kullanılır.
 * cm: baş-popo (≤19. hafta) / baş-topuk (≥20. hafta) uzunluğu; g: ortalama ağırlık (0 = 1 g altı).
 */
export const WEEKS: Record<number, { fruit: string; emoji: string; cm: number; g: number }> = {
  4: { fruit: 'poppy', emoji: '✨', cm: 0.1, g: 0 },
  5: { fruit: 'sesame', emoji: '🌱', cm: 0.2, g: 0 },
  6: { fruit: 'lentil', emoji: '🫘', cm: 0.6, g: 0 },
  7: { fruit: 'blueberry', emoji: '🫐', cm: 1.3, g: 0 },
  8: { fruit: 'grape', emoji: '🍇', cm: 1.6, g: 1 },
  9: { fruit: 'cherry', emoji: '🍒', cm: 2.3, g: 2 },
  10: { fruit: 'strawberry', emoji: '🍓', cm: 3.1, g: 4 },
  11: { fruit: 'lime', emoji: '🍋', cm: 4.1, g: 7 },
  12: { fruit: 'kiwi', emoji: '🥝', cm: 5.4, g: 14 },
  13: { fruit: 'peach', emoji: '🍑', cm: 7.4, g: 23 },
  14: { fruit: 'tangerine', emoji: '🍊', cm: 8.7, g: 43 },
  15: { fruit: 'apple', emoji: '🍎', cm: 10.1, g: 70 },
  16: { fruit: 'avocado', emoji: '🥑', cm: 11.6, g: 100 },
  17: { fruit: 'pear', emoji: '🍐', cm: 13, g: 140 },
  18: { fruit: 'bellPepper', emoji: '🫑', cm: 14.2, g: 190 },
  19: { fruit: 'tomato', emoji: '🍅', cm: 15.3, g: 240 },
  20: { fruit: 'banana', emoji: '🍌', cm: 25.6, g: 300 },
  21: { fruit: 'carrot', emoji: '🥕', cm: 26.7, g: 360 },
  22: { fruit: 'mango', emoji: '🥭', cm: 27.8, g: 430 },
  23: { fruit: 'sweetPotato', emoji: '🍠', cm: 28.9, g: 500 },
  24: { fruit: 'corn', emoji: '🌽', cm: 30, g: 600 },
  25: { fruit: 'broccoli', emoji: '🥦', cm: 34.6, g: 660 },
  26: { fruit: 'lettuce', emoji: '🥬', cm: 35.6, g: 760 },
  27: { fruit: 'cucumber', emoji: '🥒', cm: 36.6, g: 875 },
  28: { fruit: 'eggplant', emoji: '🍆', cm: 37.6, g: 1000 },
  29: { fruit: 'coconut', emoji: '🥥', cm: 38.6, g: 1200 },
  30: { fruit: 'cabbage', emoji: '🥬', cm: 39.9, g: 1300 },
  31: { fruit: 'cauliflower', emoji: '🥦', cm: 41.1, g: 1500 },
  32: { fruit: 'zucchini', emoji: '🥒', cm: 42.4, g: 1700 },
  33: { fruit: 'pineapple', emoji: '🍍', cm: 43.7, g: 1900 },
  34: { fruit: 'cantaloupe', emoji: '🍈', cm: 45, g: 2100 },
  35: { fruit: 'leek', emoji: '🌿', cm: 46.2, g: 2400 },
  36: { fruit: 'honeydew', emoji: '🍈', cm: 47.4, g: 2600 },
  37: { fruit: 'winterSquash', emoji: '🎃', cm: 48.6, g: 2900 },
  38: { fruit: 'watermelonMini', emoji: '🍉', cm: 49.8, g: 3100 },
  39: { fruit: 'pumpkin', emoji: '🎃', cm: 50.7, g: 3300 },
  40: { fruit: 'watermelon', emoji: '🍉', cm: 51.2, g: 3500 },
};

/** g = 0 → "<1 g". Ondalık ayırıcı TR/EN ortak virgül (Figma). */
export const fmtWeight = (g: number) => (g <= 0 ? '<1 g' : g >= 1000 ? `${String(Math.round(g / 100) / 10).replace('.', ',')} kg` : `${g} g`);
export const fmtCm = (cm: number) => String(cm).replace('.', ',');
/** FR6: 19. haftaya kadar baş–popo, 20. haftadan itibaren baş–topuk ölçülür. */
export const headHeel = (week: number) => week >= 20;

export function pregnancyInfo(lmp: string, today: Date) {
  const days = daysBetween(parseISODate(lmp), today);
  const week = Math.floor(days / 7);
  const day = days % 7;
  const due = addDays(parseISODate(lmp), PREGNANCY_DAYS);
  const trimester = week < 14 ? 1 : week < 28 ? 2 : 3;
  const card = WEEKS[Math.min(40, Math.max(4, week))];
  return { days, week, day, due, trimester, daysLeft: Math.max(0, PREGNANCY_DAYS - days), card };
}

/** 20 sn'den kısa kayıtlar yanlış dokunma sayılır; istatistiğe girmez (gerçek kasılmalar genellikle 30–90 sn). ⚕️ */
export const MIN_CONTRACTION_SEC = 20;
export const contractionSec = (c: { started_at: string; ended_at: string | null }) =>
  c.ended_at ? (new Date(c.ended_at).getTime() - new Date(c.started_at).getTime()) / 1000 : 0;

/** ⚕️ Kasılmalarda 5-1-1 kuralı (5 dk arayla, 1 dk süren, 1 saattir). Hekim önerisi her zaman önceliklidir. */
export function contractionStats(list: { started_at: string; ended_at: string | null }[], now = Date.now()) {
  const done = list.filter((c) => c.ended_at && contractionSec(c) >= MIN_CONTRACTION_SEC).sort((a, b) => a.started_at.localeCompare(b.started_at));
  const lastHour = done.filter((c) => now - new Date(c.started_at).getTime() <= 3_600_000);
  const durations = lastHour.map((c) => (new Date(c.ended_at!).getTime() - new Date(c.started_at).getTime()) / 1000);
  const intervals = lastHour.slice(1).map((c, i) => (new Date(c.started_at).getTime() - new Date(lastHour[i].started_at).getTime()) / 1000);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const avgDur = avg(durations);
  const avgInt = avg(intervals);
  const rule511 = lastHour.length >= 6 && avgInt != null && avgInt <= 330 && avgDur != null && avgDur >= 50;
  /** E7 "sıklaşıyor olabilir": son 1 saatte ≥4 kasılma ve ortalama aralık ≤ 7 dk (5-1-1'den önceki uyarı). */
  const frequent = rule511 || (lastHour.length >= 4 && avgInt != null && avgInt <= 420);
  return { count: lastHour.length, avgDurationSec: avgDur, avgIntervalSec: avgInt, rule511, frequent };
}
