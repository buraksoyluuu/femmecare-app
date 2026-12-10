import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/providers/AuthProvider';
import { storeHasPro } from '@/features/pro/purchases';
import { supabase } from '@/lib/supabase';
import type { Entitlements } from '@/types/database';

export const pk = {
  entitlements: ['entitlements'] as const,
  setting: (k: string) => ['setting', k] as const,
};

export function useIsAccount() {
  const { session } = useAuth();
  return !!session && !session.user.is_anonymous;
}

/** PRO (kendi aboneliği, hediye ya da partnerin aboneliği). */
export function useEntitlements() {
  const { session } = useAuth();
  return useQuery({
    queryKey: [...pk.entitlements, session?.user.id],
    enabled: !!session,
    queryFn: async (): Promise<Entitlements> => {
      const { data, error } = await supabase.rpc('my_entitlements');
      if (error) throw error;
      // Madde 6: sunucu henüz bilmiyorsa (webhook gecikmesi) mağaza kaydını esas al.
      if (!data?.pro && (await storeHasPro())) return { ...(data ?? { expires_at: null, partner: false }), pro: true, own: true } as Entitlements;
      return data;
    },
  });
}

export const useIsPro = () => useEntitlements().data?.pro ?? false;

export function useSetting<T extends Record<string, unknown>>(key: string) {
  return useQuery({
    queryKey: pk.setting(key),
    staleTime: 10 * 60_000,
    queryFn: async (): Promise<T | null> => {
      const { data, error } = await supabase.from('app_settings').select('value').eq('key', key).maybeSingle();
      if (error) throw error;
      return (data?.value as T) ?? null;
    },
  });
}
