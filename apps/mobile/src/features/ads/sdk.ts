import mobileAds, { AdsConsent, MaxAdContentRating, TestIds } from 'react-native-google-mobile-ads';

import { isProd } from '@/config/env';

/**
 * AdMob. ⚖️ Yalnızca kişiselleştirilmemiş (bağlamsal) reklam: sağlık verisi, kullanıcı kimliği ya da anahtar kelime
 * reklam isteğine eklenmez. Onay (UMP) gerekiyorsa önce Google'ın onay penceresi gösterilir.
 * Birim kimlikleri yoksa: geliştirmede Google test reklamları, üretimde reklam yerine kendi tanıtım kartımız.
 */
const units = {
  banner: process.env.EXPO_PUBLIC_ADMOB_BANNER_ID || (isProd ? '' : TestIds.ADAPTIVE_BANNER),
  rewarded: process.env.EXPO_PUBLIC_ADMOB_REWARDED_ID || (isProd ? '' : TestIds.REWARDED),
};

export const adUnit = (k: keyof typeof units) => units[k] || null;
export const AD_REQUEST = { requestNonPersonalizedAdsOnly: true } as const;

let ready: Promise<boolean> | null = null;

/** Bir kez çalışır: onay → yapılandırma → başlatma. Reklam istenemiyorsa false. */
export function initAds(): Promise<boolean> {
  ready ??= (async () => {
    try {
      const info = await AdsConsent.gatherConsent().catch(() => null);
      if (info && !info.canRequestAds) return false;
      await mobileAds().setRequestConfiguration({
        maxAdContentRating: MaxAdContentRating.PG,
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
      });
      await mobileAds().initialize();
      return true;
    } catch {
      return false;
    }
  })();
  return ready;
}

/** Profil > Gizlilik'ten reklam onayını yeniden açmak için (AB/İngiltere'de zorunlu). */
export async function showAdPrivacyOptions() {
  await AdsConsent.showPrivacyOptionsForm().catch(() => undefined);
}
