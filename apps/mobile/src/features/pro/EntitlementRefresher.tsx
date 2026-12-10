import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { pk } from '@/features/platform/api';

/** Madde 6: uygulama açılışında ve öne gelince PRO yetkisini yenile (mağaza + sunucu). */
export function EntitlementRefresher() {
  const qc = useQueryClient();
  useEffect(() => {
    qc.invalidateQueries({ queryKey: pk.entitlements });
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') qc.invalidateQueries({ queryKey: pk.entitlements });
    });
    return () => sub.remove();
  }, [qc]);
  return null;
}
