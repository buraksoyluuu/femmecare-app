import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { track } from '@/features/analytics';

import { qk } from '@/features/cycle/api';
import { LIMITS, validateName, type Mode, type Regularity } from '@/features/onboarding/model';
import { ensureSession } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useOnboarding } from '@/features/onboarding/store';
import type { NotifSlot } from '@/types/database';

/** K6: "Sık kullandıkların" üst sınırı. */
export const MAX_FAVORITES = 12;

export type ProfilePatch = Partial<{
  display_name: string | null;
  mode: Mode;
  pregnancy_lmp: string | null;
  avg_cycle_length: number;
  avg_period_length: number;
  regularity: Regularity;
  language: 'tr' | 'en';
  notif_enabled: boolean;
  notif_slot: NotifSlot;
  notif_lead_days: number;
  favorite_symptoms: string[];
  avatar: string | null;
  luna_style: { color?: string; bg?: string; home?: boolean };
  notif_private: boolean;
  show_fertility_chance: boolean | null;
  birth_year: number | null;
  notif_muted: string[];
}>;

/** İstemci tarafı doğrulama; veritabanı kısıtları ikinci savunma hattı. */
export function validatePatch(p: ProfilePatch): string | null {
  if (p.display_name != null && !validateName(p.display_name).ok) return 'name';
  if (p.avatar != null && (p.avatar.length === 0 || p.avatar.length > 40)) return 'avatar';
  if (p.avg_cycle_length != null && (p.avg_cycle_length < LIMITS.cycleLength.min || p.avg_cycle_length > LIMITS.cycleLength.max)) return 'cycle';
  if (p.avg_period_length != null && (p.avg_period_length < LIMITS.periodLength.min || p.avg_period_length > LIMITS.periodLength.max)) return 'period';
  if (p.mode === 'pregnancy' && !p.pregnancy_lmp) return 'lmp';
  if (p.favorite_symptoms != null && p.favorite_symptoms.length > MAX_FAVORITES) return 'favorites';
  if (p.notif_lead_days != null && (p.notif_lead_days < 1 || p.notif_lead_days > 3)) return 'lead';
  return null;
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: ProfilePatch) => {
      const invalid = validatePatch(patch);
      if (invalid) throw new Error(`invalid:${invalid}`);
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('not authenticated');
      const body = { ...patch, display_name: patch.display_name === undefined ? undefined : patch.display_name?.trim() || null };
      const { error } = await supabase.from('profiles').update(body).eq('id', auth.user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.profile }),
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      // Uzmana gönderilen belgeler storage'da; hesapla birlikte silinir.
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user.id;
      if (uid) {
        const bucket = supabase.storage.from('expert-docs');
        const { data: dirs } = await bucket.list(uid);
        for (const d of dirs ?? []) {
          const { data: inner } = await bucket.list(`${uid}/${d.name}`);
          const paths = (inner ?? []).map((f) => `${uid}/${d.name}/${f.name}`);
          if (paths.length) await bucket.remove(paths);
        }
      }
      const { error } = await supabase.rpc('delete_my_account');
      if (error) throw error;
      track('account_deleted');
      await supabase.auth.signOut({ scope: 'local' });
      // Cihazdaki taslak ve önbellek de temizlenir; uygulama yeni (anonim) oturumla en baştan açılır.
      useOnboarding.getState().reset();
      const keys = (await AsyncStorage.getAllKeys().catch(() => [] as readonly string[])).filter(
        (k) => k.startsWith('fc.') || k.startsWith('onboarding-'),
      );
      if (keys.length) await AsyncStorage.multiRemove(keys).catch(() => undefined);
      await ensureSession();
    },
    onSuccess: () => qc.clear(),
  });
}
