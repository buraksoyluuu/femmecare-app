import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import type { UserBadge } from '@/types/database';

/** LW ödülleri. Rozetler sunucuda hesaplanır (check_badges). */
export const BADGES = [
  { id: 'first_log', emoji: '🌱' },
  { id: 'streak_3', emoji: '🔥' },
  { id: 'streak_7', emoji: '🌟' },
  { id: 'logs_30', emoji: '📚' },
  { id: 'cycles_3', emoji: '🌙' },
  { id: 'partner', emoji: '💞' },
] as const;

export const AVATARS = ['🌸', '🌙', '🌷', '🦋', '🌻', '🍓', '🐱', '🐰', '🦊', '🐼', '🌈', '☁️'];

/** Dolap (PO Kararı 5): çift atkı partner eşleşince, yıldız pelerini PRO'da açılır; PRO bitince kilitlenir. */
export const WARDROBE = [
  { id: 'scarf', emoji: '🧣', requires: 'partner' as const },
  { id: 'cape', emoji: '✨', requires: 'pro' as const },
];

export function parseAvatar(a: string | null | undefined): { base: string; items: string[] } {
  if (!a) return { base: '🌸', items: [] };
  const items = WARDROBE.filter((w) => a.includes(w.emoji)).map((w) => w.id);
  let base = a;
  WARDROBE.forEach((w) => (base = base.split(w.emoji).join('')));
  return { base: base || '🌸', items };
}

export function composeAvatar(base: string, items: string[], allowed: { partner: boolean; pro: boolean }): string {
  return base + WARDROBE.filter((w) => items.includes(w.id) && allowed[w.requires]).map((w) => w.emoji).join('');
}

export function useBadges() {
  return useQuery({
    queryKey: ['badges'],
    queryFn: async (): Promise<UserBadge[]> => {
      const { data, error } = await supabase.from('user_badges').select('*');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useCheckBadges() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('check_badges');
      if (error) throw error;
      return data;
    },
    onSuccess: (r) => r.new.length && qc.invalidateQueries({ queryKey: ['badges'] }),
  });
}
