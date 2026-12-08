import { Platform } from 'react-native';
import mobileAds, { AdsConsent, MaxAdContentRating, TestIds } from 'react-native-google-mobile-ads';

import { isProd } from '@/config/env';

/**
 * AdMob. ⚖️ Yalnızca kişiselleştirilmemiş (bağlamsal) reklam: sağlık verisi, kullanıcı kimliği ya da anahtar kelime
 * reklam isteğine eklenmez. Onay (UMP) gerekiyorsa önce Google'ın onay penceresi gösterilir.
 * Üretim derlemesinde gerçek birimler, diğerlerinde Google test reklamları (kendi reklamına tıklama yasağı).
 */
// AdMob birimleri (gizli değil). Geliştirme/test derlemelerinde Google test reklamları gösterilir (politika gereği).
const LIVE = {
  ios: { banner: 'ca-app-pub-4872066441384078/4891630252', rewarded: 'ca-app-pub-4872066441384078/4059049830' },
  android: { banner: 'ca-app-pub-4872066441384078/3348603396', rewarded: 'ca-app-pub-4872066441384078/4219491077' },
};
const live = Platform.OS === 'ios' ? LIVE.ios : LIVE.android;
const units = {
  banner: isProd ? live.banner : TestIds.ADAPTIVE_BANNER,
  rewarded: isProd ? live.rewarded : TestIds.REWARDED,
};
/** Tam ekran birimi sunucu ayarından gelir (app_settings.ads.interstitial.unit_ios/unit_android); test derlemesinde Google test birimi. */
export const interstitialUnit = (server: { unit_ios?: string; unit_android?: string } | undefined) =>
  isProd ? (Platform.OS === 'ios' ? server?.unit_ios : server?.unit_android) || null : TestIds.INTERSTITIAL;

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
