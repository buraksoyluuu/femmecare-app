/**
 * Tek kaynak: takip moduna göre arayüz kararları (madde 1).
 * Hiçbir ekran mod davranışını kendi başına varsaymaz; bu config'i okur.
 * ⚕️ Perimenopoz eşiği (12 ay kesintisiz regl olmaması) klinik tanımdır; uygulama tanı koymaz, hekime yönlendirir.
 */
import type { Mode } from '@/features/onboarding/model';

export type CalendarLayers = {
  /** Gelecek regl tahmini (kesikli/aralık). */
  predictedPeriod: boolean;
  /** Doğurgan pencere + yumurtlama. */
  fertility: boolean;
  /** Regl düzenleme düğmesi. */
  editPeriods: boolean;
  /** Ortalama döngü/regl özetleri yerine "son regl: X gün önce" ve regl olmayan gün sayacı. */
  sinceLastSummary: boolean;
};

export type ModeConfig = {
  mode: Mode;
  /** Header alt başlığı (tek satır). */
  headerSub: string;
  /** Kayıt ekranı başlığında ne gösterilir. */
  logTitle: 'phase' | 'pregnancyWeek' | 'sinceLastPeriod';
  calendar: CalendarLayers;
  /** Rahatla sekmesi içerik seti. */
  relief: 'cramp' | 'hotFlash' | 'pregnancy';
  /** Hikâye şeridinde gösterilen konular (sırayla). */
  storyTopics: string[];
  /** Hikâye başlığında/içinde geçmemesi gereken anahtar kelimeler (içerik filtresi). */
  storyBlocklist: RegExp | null;
  /** Bu modda hiçbir ekranda görünmemesi gereken terimler (snapshot testleri). */
  forbiddenTerms: RegExp | null;
  /** Ana karttaki "gebe kalma ihtimali" göstergesi bu modda var mı? */
  fertilityChance: boolean;
};

const CYCLE_TOPICS = ['forYou', 'period101', 'pms', 'nutrition', 'exercise', 'sleep', 'partner'];

export const MODE_CONFIG: Record<Mode, ModeConfig> = {
  cycle: {
    mode: 'cycle',
    headerSub: 'mode.sub.cycle',
    logTitle: 'phase',
    calendar: { predictedPeriod: true, fertility: true, editPeriods: true, sinceLastSummary: false },
    relief: 'cramp',
    storyTopics: CYCLE_TOPICS,
    storyBlocklist: /gebelik haftas|trimester|doğum çantas|menopoz|sıcak basma|pregnancy week|birth bag|menopause|hot flash/i,
    forbiddenTerms: /trimester|gebelik haftası|sıcak basması analizi/i,
    fertilityChance: true,
  },
  ttc: {
    mode: 'ttc',
    headerSub: 'mode.sub.ttc',
    logTitle: 'phase',
    calendar: { predictedPeriod: true, fertility: true, editPeriods: true, sinceLastSummary: false },
    relief: 'cramp',
    storyTopics: ['forYou', 'period101', 'nutrition', 'exercise', 'sleep', 'partner'],
    storyBlocklist: /trimester|doğum çantas|menopoz|sıcak basma|birth bag|menopause|hot flash/i,
    forbiddenTerms: /trimester|gebelik haftası|sıcak basması analizi/i,
    fertilityChance: true,
  },
  pregnancy: {
    mode: 'pregnancy',
    headerSub: 'mode.sub.pregnancy',
    logTitle: 'pregnancyWeek',
    calendar: { predictedPeriod: false, fertility: false, editPeriods: false, sinceLastSummary: false },
    relief: 'pregnancy',
    storyTopics: ['forYou', 'nutrition', 'exercise', 'birthPrep', 'sleep', 'partner'],
    storyBlocklist: /foliküler|luteal|yumurtlama|regl krampı|\bpms\b|menopoz|sıcak basma|follicular|ovulation|period cramp|menopause|hot flash/i,
    forbiddenTerms: /foliküler|luteal|yumurtlama günü|doğurgan|gebe kalma ihtimali|follicular|fertile window/i,
    fertilityChance: false,
  },
  perimenopause: {
    mode: 'perimenopause',
    headerSub: 'mode.sub.perimenopause',
    logTitle: 'sinceLastPeriod',
    calendar: { predictedPeriod: false, fertility: false, editPeriods: true, sinceLastSummary: true },
    relief: 'hotFlash',
    storyTopics: ['forYou', 'hotFlash', 'sleep', 'nutrition', 'exercise', 'partner'],
    storyBlocklist: /foliküler|luteal|yumurtlama|regl krampı|\bpms\b|gebelik haftası|trimester|follicular|ovulation|period cramp|pregnancy week/i,
    forbiddenTerms: /foliküler|luteal|yumurtlama|doğurgan|gebe kalma ihtimali|döngünün \d+\. günü|trimester|follicular|ovulation|fertile/i,
    fertilityChance: false,
  },
};

export const modeConfig = (m: Mode | null | undefined): ModeConfig => MODE_CONFIG[m ?? 'cycle'] ?? MODE_CONFIG.cycle;

/** 12 ay (365 gün) kesintisiz regl olmaması: menopoz eşiği bilgilendirmesi. */
export const MENOPAUSE_THRESHOLD_DAYS = 365;

export function periStatus(daysSinceLast: number | null): { kind: 'noData' } | { kind: 'recent' | 'gap' | 'threshold'; days: number } {
  if (daysSinceLast == null) return { kind: 'noData' };
  if (daysSinceLast >= MENOPAUSE_THRESHOLD_DAYS) return { kind: 'threshold', days: daysSinceLast };
  if (daysSinceLast >= 60) return { kind: 'gap', days: daysSinceLast };
  return { kind: 'recent', days: daysSinceLast };
}
