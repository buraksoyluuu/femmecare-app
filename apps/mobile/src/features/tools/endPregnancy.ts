import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { useUpdateProfile } from '@/features/profile/api';
import { supabase } from '@/lib/supabase';

export const BIRTH_KEY = 'fc.pregnancy.birth';

/**
 * G2/G3 ortak bitiş: (isteğe bağlı) gebelik kayıtlarını sil, modu kapat, ana ekrana dön.
 * Sebep sunucuya gönderilmez; doğum bilgisi yalnızca cihazda saklanır.
 */
export function useEndPregnancy() {
  const qc = useQueryClient();
  const update = useUpdateProfile();
  return async ({ keep, birth, notifOff }: { keep: boolean; birth?: { date: string; baby: string | null }; notifOff?: boolean }) => {
    if (birth) await AsyncStorage.setItem(BIRTH_KEY, JSON.stringify(birth));
    if (!keep) {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      if (uid) {
        for (const table of ['kick_sessions', 'contractions'] as const) {
          const { error } = await supabase.from(table).delete().eq('user_id', uid);
          if (error) throw error;
        }
      }
      if (!birth) await AsyncStorage.removeItem(BIRTH_KEY);
    }
    await update.mutateAsync({ mode: 'cycle', ...(notifOff ? { notif_enabled: false } : {}) });
    void qc.invalidateQueries({ queryKey: ['tool'] });
    void qc.invalidateQueries({ queryKey: ['local', 'birth'] });
    router.dismissAll();
    router.replace('/(tabs)/today');
  };
}
