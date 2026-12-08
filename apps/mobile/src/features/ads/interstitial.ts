import { AdEventType, InterstitialAd } from 'react-native-google-mobile-ads';

import { AD_REQUEST, initAds } from './sdk';

/** Önceden yüklenmiş tek tam ekran reklam; gösterilince yenisi yüklenir. Hazır değilse beklemez, atlar. */
let ad: InterstitialAd | null = null;
let unitId: string | null = null;
let loaded = false;

export async function preloadInterstitial(unit: string) {
  if (!(await initAds())) return;
  if (ad && unitId === unit) return;
  unitId = unit;
  loaded = false;
  ad = InterstitialAd.createForAdRequest(unit, AD_REQUEST);
  ad.addAdEventListener(AdEventType.LOADED, () => (loaded = true));
  ad.addAdEventListener(AdEventType.ERROR, () => (loaded = false));
  ad.addAdEventListener(AdEventType.CLOSED, () => {
    loaded = false;
    ad?.load();
  });
  ad.load();
}

export async function showInterstitialIfReady(): Promise<boolean> {
  if (!ad || !loaded) return false;
  try {
    await ad.show();
    return true;
  } catch {
    return false;
  }
}
