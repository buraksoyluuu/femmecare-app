import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';

/** 13a–c çift oyunları desteleri. Metinler i18n: games.cards.<deck>.<key>. ⚖️ +18 modül; yaş beyanı + karşılıklı rıza. */
export const DECKS = {
  romance: ['massage', 'memories', 'letter', 'dance', 'bath', 'compliments', 'stargaze', 'breakfast'],
  empathy: ['dayHigh', 'needToday', 'proud', 'worry', 'thanks', 'support', 'dream', 'comfort'],
  truth: ['firstImpression', 'favoriteDate', 'secretTalent', 'songUs', 'dareCook', 'dareDance', 'darePhoto', 'dareNote'],
} as const;
export type Deck = keyof typeof DECKS;

export const MOODS = [
  { id: 'good', emoji: '😊' },
  { id: 'sensitive', emoji: '🥺' },
  { id: 'crampy', emoji: '😩' },
  { id: 'tired', emoji: '😴' },
  { id: 'irritable', emoji: '😠' },
  { id: 'energetic', emoji: '⚡' },
] as const;
export type Mood = (typeof MOODS)[number]['id'];

export const REACTIONS = [
  { id: 'love', emoji: '❤️' },
  { id: 'laugh', emoji: '😂' },
  { id: 'later', emoji: '⏳' },
  { id: 'done', emoji: '✅' },
] as const;

export function drawCard(deck: Deck, exclude?: string, rnd: () => number = Math.random): string {
  const pool = DECKS[deck].filter((k) => k !== exclude);
  return pool[Math.floor(rnd() * pool.length)];
}

type Card = { id: string; deck: Deck; card_key: string; reaction: string | null; sent_at: string };
export type GamesStatus = {
  linked: boolean;
  me: boolean;
  partner: boolean;
  inbox: Card[];
  sent: Card[];
  guess_today: { guess: Mood; actual: Mood | null } | null;
  partner_guess_today: { guess: Mood; actual: Mood | null } | null;
};

const key = ['couple', 'games'] as const;

export function useGamesStatus(enabled: boolean) {
  return useQuery({
    queryKey: key,
    enabled,
    queryFn: async (): Promise<GamesStatus> => {
      const { data, error } = await supabase.rpc('couple_games_status' as never);
      if (error) throw error;
      return data as GamesStatus;
    },
  });
}

function useRpc<A extends Record<string, unknown>>(fn: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: A) => {
      const { data, error } = await supabase.rpc(fn as never, args as never);
      if (error) throw error;
      return data as { ok?: boolean; code?: string } | null;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key }),
  });
}

export const useOptIn = () => useRpc<{ p_age18: boolean; p_share: boolean; p_notify: boolean }>('couple_games_optin');
export const useOptOut = () => useRpc<Record<string, never>>('couple_games_optout');
export const useSendCard = () => useRpc<{ p_deck: Deck; p_key: string }>('send_couple_card');
export const useReact = () => useRpc<{ p_id: string; p_reaction: string }>('react_couple_card');
export const useGuess = () => useRpc<{ p_guess: Mood }>('guess_partner_mood');
export const useAnswerMood = () => useRpc<{ p_actual: Mood }>('answer_my_mood');
