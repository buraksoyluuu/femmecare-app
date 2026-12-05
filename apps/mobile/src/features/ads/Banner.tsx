import { useEffect, useState } from 'react';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { AD_REQUEST, adUnit, initAds } from './sdk';

/** AdMob uyarlanabilir satır içi banner. Yüklenemezse onFail ile tanıtım kartına düşülür. */
export function Banner({ onFail }: { onFail: () => void }) {
  const unit = adUnit('banner');
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!unit) return onFail();
    void initAds().then((r) => (r ? setOk(true) : onFail()));
  }, [unit, onFail]);
  if (!unit || !ok) return null;
  return <BannerAd unitId={unit} size={BannerAdSize.INLINE_ADAPTIVE_BANNER} requestOptions={AD_REQUEST} onAdFailedToLoad={onFail} />;
}
