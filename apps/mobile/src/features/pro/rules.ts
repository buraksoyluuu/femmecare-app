/**
 * PRO sınırları ve paywall sıklığı (Figma 24). Saf fonksiyonlar — test edilir.
 * Paywall (proaktif tam ekran): ilk 3 gün yok, günde ≤1, haftada ≤3, 3 kapatmada 7 gün ara, hassas akışta hiç.
 * Kullanıcının kendisinin dokunduğu PRO özelliği (ör. Luna limiti) her zaman açıklama ekranı gösterir.
 */
export type PaywallCaps = { enabled: boolean; first_days_free: number; max_per_day: number; max_per_week: number; cooldown_after_dismiss: number; cooldown_days: number };
export const DEFAULT_CAPS: PaywallCaps = { enabled: false, first_days_free: 3, max_per_day: 1, max_per_week: 3, cooldown_after_dismiss: 3, cooldown_days: 7 };

export type PaywallHistory = { shown: number[]; dismissStreak: number; lastDismissAt: number | null };

const DAY = 86_400_000;

export function canShowProactive(h: PaywallHistory, caps: PaywallCaps, installedAt: number, now: number, sensitive: boolean): boolean {
  if (!caps.enabled || sensitive) return false;
  if (now - installedAt < caps.first_days_free * DAY) return false;
  if (h.dismissStreak >= caps.cooldown_after_dismiss && h.lastDismissAt && now - h.lastDismissAt < caps.cooldown_days * DAY) return false;
  const day = h.shown.filter((t) => now - t < DAY).length;
  const week = h.shown.filter((t) => now - t < 7 * DAY).length;
  return day < caps.max_per_day && week < caps.max_per_week;
}

export function recordShown(h: PaywallHistory, now: number): PaywallHistory {
  return { ...h, shown: [...h.shown.filter((t) => now - t < 7 * DAY), now] };
}

export function recordDismiss(h: PaywallHistory, now: number, caps: PaywallCaps): PaywallHistory {
  // Ara bittiyse sayaç sıfırdan başlar.
  const expired = h.lastDismissAt && now - h.lastDismissAt >= caps.cooldown_days * DAY && h.dismissStreak >= caps.cooldown_after_dismiss;
  return { ...h, dismissStreak: (expired ? 0 : h.dismissStreak) + 1, lastDismissAt: now };
}

export const PRO_FEATURES = ['luna', 'patterns', 'report', 'insights', 'expert', 'pregnancy', 'peri', 'partner', 'wardrobe', 'adFree'] as const;

/** Reklam (yalnızca ücretsiz): ilk günden itibaren, günde ≤max_per_day. first_days_free yalnızca sunucu >0 verirse uygulanır. */
export type AdCaps = { enabled: boolean; first_days_free?: number; max_per_day: number };
export function canShowAd(shownToday: number, caps: AdCaps | null, installedAt: number, now: number, pro: boolean): boolean {
  if (!caps?.enabled || pro) return false;
  if ((caps.first_days_free ?? 0) > 0 && now - installedAt < caps.first_days_free! * DAY) return false;
  return shownToday < caps.max_per_day;
}

/** Tam ekran reklam (yalnızca ücretsiz): doğal geçiş anlarında, sıklık sınırlı, ilk oturumda yok. */
export type InterstitialCaps = { enabled: boolean; min_gap_sec: number; max_per_day: number; skip_first_session: boolean; placements?: string[] };
export const DEFAULT_INTERSTITIAL: InterstitialCaps = { enabled: true, min_gap_sec: 180, max_per_day: 4, skip_first_session: true };
export type InterstitialState = { day: string; count: number; lastAt: number };
export function canShowInterstitial(
  st: InterstitialState,
  caps: Partial<InterstitialCaps> | null | undefined,
  o: { now: number; today: string; pro: boolean; firstSession: boolean; placement: string },
): boolean {
  const c = { ...DEFAULT_INTERSTITIAL, ...(caps ?? {}) };
  if (!c.enabled || o.pro) return false;
  if (c.placements && !c.placements.includes(o.placement)) return false;
  if (c.skip_first_session && o.firstSession) return false;
  const count = st.day === o.today ? st.count : 0;
  if (count >= c.max_per_day) return false;
  return o.now - st.lastAt >= c.min_gap_sec * 1000;
}
