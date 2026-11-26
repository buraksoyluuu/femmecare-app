import { Platform } from 'react-native';

import type { HotFlashWidgetProps } from './HotFlashWidget';

type Insert = (row: { kind: 'hot_flash'; at: string; intensity: number }) => Promise<unknown>;

const localDay = (d = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Widget modülü yalnızca iOS'ta yüklenir (Android/Jest'te yok). */
function widget(): { default: { getTimeline(): Promise<{ props: HotFlashWidgetProps }[]>; updateSnapshot(p: HotFlashWidgetProps): void } } | null {
  if (Platform.OS !== 'ios') return null;
  try {
    return require('./HotFlashWidget');
  } catch {
    return null;
  }
}

/**
 * PM6: widget'ta bekleyen "+1" basışlarını kayda geçirir, ardından widget'ı bugünkü sayıyla günceller.
 * Hata olursa sessizce geçer (widget yoksa ya da iOS 17 altıysa).
 */
export async function syncHotFlashWidget(opts: { todayCount: number; insert: Insert; iconOnly: boolean; labelHot: string; labelToday: string }) {
  const w = widget()?.default;
  if (!w) return 0;
  let added = 0;
  try {
    const entries = await w.getTimeline();
    const pending = entries.length ? entries[entries.length - 1].props?.pending ?? [] : [];
    for (const at of pending) {
      await opts.insert({ kind: 'hot_flash', at, intensity: 2 });
      added++;
    }
  } catch {
    // zaman çizelgesi okunamadı
  }
  try {
    w.updateSnapshot({ count: opts.todayCount + added, day: localDay(), pending: [], iconOnly: opts.iconOnly, labelHot: opts.labelHot, labelToday: opts.labelToday });
  } catch {
    // widget güncellenemedi
  }
  return added;
}

/** Widget eklentisi bu derlemede var mı (App Group yapılandırılmışsa iOS'ta true). */
export function widgetAvailable(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return !!require('expo-widgets').widgetsDirectory;
  } catch {
    return false;
  }
}
