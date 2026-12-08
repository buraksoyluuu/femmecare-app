import { useEffect } from 'react';

import { useProfile } from '@/features/cycle/api';
import { useEntitlements } from '@/features/platform/api';
import { useUpdateProfile } from '@/features/profile/api';
import { composeAvatar, parseAvatar } from '@/features/rewards/api';
import { useAuth } from '@/providers/AuthProvider';

import { identify } from './purchases';

/** RevenueCat kimliğini oturumla eşler; PRO/partner bitince kilitli dolap öğelerini avatardan çıkarır (PO Kararı 5). */
export function PurchasesSync() {
  const { session } = useAuth();
  const uid = session && !session.user.is_anonymous ? session.user.id : null;
  const ent = useEntitlements();
  const profile = useProfile();
  const update = useUpdateProfile();
  const { mutate } = update;

  useEffect(() => {
    void identify(uid).catch(() => undefined);
  }, [uid]);

  const avatar = profile.data?.avatar;
  const pro = ent.data?.pro;
  const partner = ent.data?.partner;
  useEffect(() => {
    if (!avatar || pro === undefined) return;
    const p = parseAvatar(avatar);
    // Seri ödülleri kalıcıdır; yalnızca PRO/partner öğeleri yetki bitince çıkarılır.
    const allowed = composeAvatar(p.base, p.items, { start: true, pro: !!pro, partner: !!partner, streak_3: true, streak_7: true, stories_5: true, first_log: true, logs_30: true, cycles_3: true, stories_20: true });
    if (allowed !== avatar) mutate({ avatar: allowed });
  }, [avatar, pro, partner, mutate]);

  return null;
}
