import { router } from 'expo-router';

import { canShowProactive, DEFAULT_CAPS, recordShown, type PaywallCaps } from './rules';
import { useProStore } from './store';

export type PaywallTrigger = 'luna_limit' | 'report' | 'patterns' | 'insights' | 'pregnancy' | 'peri' | 'wardrobe' | 'profile' | 'proactive';

/** Kullanıcının dokunduğu PRO özelliği: her zaman açıklama ekranı. */
export function openPaywall(trigger: PaywallTrigger) {
  router.push({ pathname: '/paywall', params: { trigger } });
}

/** Proaktif paywall: sıklık sınırlarına uyar; hassas akışlarda (kriz, gebelik kaybı, uyarı belirtisi) asla. */
export function maybeOpenProactivePaywall(caps: PaywallCaps | null, pro: boolean, sensitive = false): boolean {
  if (pro) return false;
  const s = useProStore.getState();
  const now = Date.now();
  if (!canShowProactive(s, { ...DEFAULT_CAPS, ...(caps ?? {}) }, s.installedAt, now, sensitive)) return false;
  s.set(recordShown(s, now));
  openPaywall('proactive');
  return true;
}
