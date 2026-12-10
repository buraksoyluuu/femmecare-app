import type { TFunction } from 'i18next';
import { Share } from 'react-native';

import { track } from '@/features/analytics';

export const STORE_LINKS = {
  ios: 'https://apps.apple.com/app/id6819404717',
  android: 'https://play.google.com/store/apps/details?id=app.femmecare.pair',
};

/** Samimi arkadaş daveti: sistem paylaşım sayfası (WhatsApp, Instagram, SMS…). */
export async function inviteFriends(t: TFunction, source: string) {
  const message = t('invite.message', STORE_LINKS);
  try {
    const r = await Share.share({ message });
    track('invite_shared', { source, result: r.action === Share.sharedAction ? 'shared' : 'dismissed' });
  } catch {
    track('invite_shared', { source, result: 'error' });
  }
}
