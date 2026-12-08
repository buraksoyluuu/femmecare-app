/** Web'de reklam SDK'sı yok; tanıtım kartı gösterilir. */
export const adUnit = (_k: 'banner' | 'rewarded') => null;
export const interstitialUnit = (_server?: { unit_ios?: string; unit_android?: string }) => null;
export const AD_REQUEST = { requestNonPersonalizedAdsOnly: true } as const;
export const initAds = async () => false;
export const showAdPrivacyOptions = async () => undefined;
