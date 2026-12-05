import { AdEventType, RewardedAd, RewardedAdEventType } from 'react-native-google-mobile-ads';

import { AD_REQUEST, adUnit, initAds } from './sdk';

/** Ödüllü video (Luna +1 soru, günde 1). Ödül yalnızca video sonuna kadar izlenirse verilir. */
export const rewardedAvailable = Boolean(adUnit('rewarded'));

export async function showRewarded(): Promise<boolean> {
  const unit = adUnit('rewarded');
  if (!unit || !(await initAds())) return false;
  const ad = RewardedAd.createForAdRequest(unit, AD_REQUEST);
  return new Promise<boolean>((resolve) => {
    let earned = false;
    const offs = [
      ad.addAdEventListener(RewardedAdEventType.LOADED, () => void ad.show().catch(() => done(false))),
      ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      }),
      ad.addAdEventListener(AdEventType.CLOSED, () => done(earned)),
      ad.addAdEventListener(AdEventType.ERROR, () => done(false)),
    ];
    const timer = setTimeout(() => done(false), 15000);
    function done(v: boolean) {
      clearTimeout(timer);
      offs.forEach((off) => off());
      resolve(v);
    }
    ad.load();
  });
}
