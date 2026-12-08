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
  { id: 'stories_5', emoji: '📖' },
  { id: 'stories_20', emoji: '🎓' },
] as const;

export const AVATARS = ['🌸', '🌙', '🌷', '🦋', '🌻', '🍓', '🐱', '🐰', '🦊', '🐼', '🌈', '☁️'];

/**
 * Dolap (PO Kararı 5 + LW0): çift atkı partner eşleşince, yıldız pelerini PRO'da açılır (PRO bitince kilitlenir);
 * kapüşonlu mont 3, çiçek tacı 7 günlük kayıt serisiyle (rozet) kalıcı açılır.
 */
export type Unlock = 'start' | 'partner' | 'pro' | 'streak_3' | 'streak_7' | 'stories_5' | 'first_log' | 'logs_30' | 'cycles_3' | 'stories_20';
export const WARDROBE: { id: string; emoji: string; requires: Unlock }[] = [
  // B-38: ilk gün hemen giydirilebilen başlangıç kıyafetleri — dolap boş/kilitli görünmesin.
  { id: 'bow', emoji: '🎀', requires: 'start' },
  { id: 'heart', emoji: '💗', requires: 'start' },
  { id: 'hoodie', emoji: '🧥', requires: 'streak_3' },
  { id: 'crown', emoji: '🌼', requires: 'streak_7' },
  { id: 'scarf', emoji: '🧣', requires: 'partner' },
  { id: 'cape', emoji: '✨', requires: 'pro' },
  { id: 'glasses', emoji: '👓', requires: 'stories_5' },
  // Figma M3 ek aksesuarlar: ilk günden ulaşılabilir küçük hedefler + uzun vadeli ödüller.
  { id: 'coffee', emoji: '☕', requires: 'first_log' },
  { id: 'sleepcap', emoji: '💤', requires: 'logs_30' },
  { id: 'headphones', emoji: '🎧', requires: 'stories_20' },
];

export { STREAK_GOALS } from './goals';
import { STREAK_GOALS } from './goals';

export function nextStreakGoal(streak: number) {
  return STREAK_GOALS.find((g) => streak < g.days) ?? null;
}

/** Rozetlerden + yetkilerden açık dolap öğeleri. */
export function wardrobeAllowed(badges: string[], ent: { partner?: boolean; pro?: boolean } | undefined): Record<Unlock, boolean> {
  const has = (b: string) => badges.includes(b);
  return {
    start: true,
    partner: !!ent?.partner,
    pro: !!ent?.pro,
    streak_3: has('streak_3'),
    streak_7: has('streak_7'),
    stories_5: has('stories_5'),
    first_log: has('first_log'),
    logs_30: has('logs_30'),
    cycles_3: has('cycles_3'),
    stories_20: has('stories_20'),
  };
}

export function parseAvatar(a: string | null | undefined): { base: string; items: string[] } {
  if (!a) return { base: '🌸', items: [] };
  const items = WARDROBE.filter((w) => a.includes(w.emoji)).map((w) => w.id);
  let base = a;
  WARDROBE.forEach((w) => (base = base.split(w.emoji).join('')));
  return { base: base || '🌸', items };
}

export function composeAvatar(base: string, items: string[], allowed: Record<Unlock, boolean>): string {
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
