import { useCallback, useEffect } from 'react';
import { track } from '@/features/analytics';

import { toISODate } from '@/features/onboarding/model';
import { useEntitlements, useSetting } from '@/features/platform/api';
import { canShowInterstitial, type InterstitialCaps } from '@/features/pro/rules';
import { useProStore } from '@/features/pro/store';

import { preloadInterstitial, showInterstitialIfReady } from './interstitial';
import { interstitialUnit } from './sdk';

/** Bu uygulama oturumu ilk kurulum oturumu mu (ilk oturumda tam ekran reklam yok). */
const SESSION_START = Date.now();

export type InterstitialPlacement = 'log_saved' | 'story_done' | 'article_done' | 'exercise_done';

/**
 * Doğal geçiş anlarında tam ekran reklam. ⚖️ Asla: kanama uyarısı/112, kayıp içerikleri, ödeme, Luna sohbeti.
 * Çağıran ekran bu yerlerde tetiklemez; sıklık ve kapsam sunucudan (app_settings.ads.interstitial) yönetilir.
 */
export function useInterstitial() {
  const ent = useEntitlements();
  const ads = useSetting<{ enabled?: boolean; interstitial?: Partial<InterstitialCaps> & { unit_ios?: string; unit_android?: string } }>('ads');
  const pro = !!ent.data?.pro;
  const cfg = ads.data?.interstitial;
  const unit = ads.data?.enabled === false ? null : interstitialUnit(cfg);

  useEffect(() => {
    if (unit && !pro && ent.data) void preloadInterstitial(unit);
  }, [unit, pro, ent.data]);

  return useCallback(
    (placement: InterstitialPlacement) => {
      if (!unit || !ent.data) return;
      const st = useProStore.getState();
      const now = Date.now();
      const today = toISODate(new Date());
      const firstSession = st.installedAt >= SESSION_START - 60_000;
      if (!canShowInterstitial(st.inter, cfg, { now, today, pro, firstSession, placement })) return;
      // Ekran geçişi bitsin diye kısa gecikme.
      setTimeout(() => {
        void showInterstitialIfReady().then((shown) => {
          if (!shown) return;
          track('ad_interstitial', { placement });
          const cur = useProStore.getState().inter;
          useProStore.getState().set({ inter: { day: today, count: (cur.day === today ? cur.count : 0) + 1, lastAt: now } });
        });
      }, 600);
    },
    [unit, ent.data, cfg, pro],
  );
}
