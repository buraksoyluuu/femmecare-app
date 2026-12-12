/**
 * LQ1/LQ4 Luna'ya kişiye özel soru önerileri — "neden bu soru?" gerekçesiyle.
 * Kaynak: mod, faz, gecikme, gebelik haftası ve SON 2 GÜNÜN kayıtları (cihazda hesaplanır; sunucuya yalnızca
 * kullanıcının seçtiği soru metni gider). Öneriler soru biçimindedir; yanıtı Luna'nın genel bilgi kuralları verir.
 * ⚕️ Klinik ön inceleme (yapay zekâ, kılavuz temelli): sorular teşhis ima etmez; kırmızı bayrak belirtilerinde
 * (çok yoğun kanama, gebelikte kanama/ağrı) soru yerine "ne zaman hekime" sorusu önerilir. Hekim onayı bekliyor.
 */

export type SuggestCat = 'forYou' | 'pain' | 'mood' | 'nutrition';
export type Suggestion = { id: string; cat: SuggestCat; reason: string; reasonVars?: Record<string, string | number>; q: string };

export type SuggestInput = {
  mode: 'cycle' | 'ttc' | 'pregnancy' | 'perimenopause';
  phase?: 'menstrual' | 'follicular' | 'ovulation' | 'luteal' | null;
  cycleDay?: number | null;
  lateDays?: number | null;
  pregWeek?: number | null;
  /** Son 2 günde işaretlenen belirti/ruh hali kimlikleri (en yeni önce). */
  recent: string[];
};

/** Belirti → (kategori, soru anahtarı). Sıra = öncelik. */
const FROM_LOG: [string, SuggestCat, string][] = [
  ['very_heavy', 'pain', 'heavyFlow'],
  ['clots', 'pain', 'heavyFlow'],
  ['headache', 'pain', 'headache'],
  ['migraine', 'pain', 'headache'],
  ['cramp', 'pain', 'cramp'],
  ['backPain', 'pain', 'cramp'],
  ['bloating', 'nutrition', 'bloating'],
  ['cravings', 'nutrition', 'cravings'],
  ['nausea', 'nutrition', 'nausea'],
  ['fatigue', 'forYou', 'fatigue'],
  ['daytimeSleepy', 'forYou', 'fatigue'],
  ['anxious', 'mood', 'anxious'],
  ['stressed', 'mood', 'anxious'],
  ['sad', 'mood', 'low'],
  ['moodSwings', 'mood', 'moodSwings'],
  ['irritable', 'mood', 'moodSwings'],
  ['acne', 'forYou', 'acne'],
  ['hotFlash', 'forYou', 'hotFlash'],
  ['nightSweats', 'forYou', 'hotFlash'],
];

const PHASE_Q: Record<string, [SuggestCat, string][]> = {
  menstrual: [['pain', 'periodPain'], ['nutrition', 'ironFood']],
  follicular: [['forYou', 'energyPhase'], ['nutrition', 'exercisePhase']],
  ovulation: [['forYou', 'ovulationSigns'], ['forYou', 'fertileWindow']],
  luteal: [['nutrition', 'cravings'], ['mood', 'pmsMood'], ['forYou', 'pmsSleep']],
};

/** Moda göre aynı belirtinin sorusu (perimenopozda "regl öncesi…" soruları anlamsız; TTC'de gecikme/test öne çıkar). */
const MODE_Q: Partial<Record<SuggestInput['mode'], Record<string, string>>> = {
  perimenopause: { cramp: 'periPain', headache: 'periHeadache', bloating: 'periBloating', cravings: 'periWeight', fatigue: 'periFatigue', acne: 'periSkin', moodSwings: 'periMood', low: 'periMood', anxious: 'periMood' },
  ttc: { cramp: 'ttcCramp', nausea: 'ttcEarlySigns' },
};

export function personalSuggestions(i: SuggestInput): Suggestion[] {
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  const add = (cat: SuggestCat, q: string, reason: string, reasonVars?: Suggestion['reasonVars']) => {
    if (seen.has(q)) return;
    seen.add(q);
    out.push({ id: q, cat, q, reason, reasonVars });
  };

  // 1) Kayda dayalı: "Dün baş ağrısı kaydettin"
  for (const [id, cat, q] of FROM_LOG) {
    if (!i.recent.includes(id)) continue;
    if (i.mode === 'pregnancy' && (q === 'heavyFlow' || q === 'cramp')) add('pain', 'pregPain', 'logged', { item: id });
    else add(cat, MODE_Q[i.mode]?.[q] ?? q, 'logged', { item: id });
  }

  // 2) Duruma dayalı
  if (i.mode === 'pregnancy') {
    if (i.pregWeek) add('forYou', 'pregWeek', 'pregWeek', { n: i.pregWeek });
    add('nutrition', 'pregFood', 'pregnancy');
    add('mood', 'pregSleep', 'pregnancy');
  } else if (i.mode === 'perimenopause') {
    add('forYou', 'hotFlash', 'peri');
    add('mood', 'periMood', 'peri');
    add('forYou', 'periDoctor', 'peri');
  } else {
    if (i.lateDays && i.lateDays > 0) add('forYou', 'late', 'late', { n: i.lateDays });
    if (i.phase) for (const [cat, q] of PHASE_Q[i.phase] ?? []) add(cat, q, `phase.${i.phase}`, { n: i.cycleDay ?? '' });
    if (i.mode === 'ttc' && i.phase === 'luteal') add('forYou', 'ttcTest', 'ttc');
    if (i.mode === 'ttc') add('forYou', 'ttcTiming', 'ttc');
  }

  // 3) Herkese açık sabitler (her kategoride en az bir öneri olsun)
  // Gebelikte genel kramp/takviye önerileri verilmez; yerine "ne zaman acil?" sorusu (⚕️ kırmızı bayrak).
  if (i.mode === 'pregnancy') {
    add('pain', 'pregPain', 'pregnancy');
    add('forYou', 'pregDoctor', 'pregnancy');
    add('mood', 'pregMood', 'pregnancy');
    add('nutrition', 'pregSupplements', 'pregnancy');
  } else {
    add('forYou', 'whenDoctor', 'general');
    add('pain', i.mode === 'perimenopause' ? 'periPain' : 'painRelief', 'general');
    add('mood', i.mode === 'perimenopause' ? 'periMood' : 'stressCycle', 'general');
    add('nutrition', 'magnesium', 'general');
  }
  return out;
}
