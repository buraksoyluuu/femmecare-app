import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { LunaMessage, LunaPrompt, LunaQuota, TrackingMode } from '@/types/database';

export const lk = {
  messages: ['luna', 'messages'] as const,
  quota: ['luna', 'quota'] as const,
  prompts: (locale: string, mode: string) => ['luna', 'prompts', locale, mode] as const,
};

export function useLunaMessages() {
  return useQuery({
    queryKey: lk.messages,
    queryFn: async (): Promise<LunaMessage[]> => {
      const { data, error } = await supabase.from('luna_messages').select('*').order('id', { ascending: false }).limit(60);
      if (error) throw error;
      return (data ?? []).reverse();
    },
  });
}

export function useLunaQuota() {
  return useQuery({
    queryKey: lk.quota,
    queryFn: async (): Promise<LunaQuota> => {
      const { data, error } = await supabase.rpc('luna_quota');
      if (error) throw error;
      return data;
    },
  });
}

export function useLunaPrompts(locale: 'tr' | 'en', mode: TrackingMode) {
  return useQuery({
    queryKey: lk.prompts(locale, mode),
    staleTime: 30 * 60_000,
    queryFn: async (): Promise<LunaPrompt[]> => {
      const { data, error } = await supabase.from('luna_prompts').select('*').eq('locale', locale).eq('active', true).contains('modes', [mode]).order('sort').limit(4);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export type LunaError = 'limit' | 'too_long' | 'unavailable' | 'auth' | 'network' | 'model_error';
export type LunaReply = { reply: string; safety?: boolean };

export function useAskLuna() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { message: string; locale: 'tr' | 'en' }): Promise<LunaReply> => {
      const { data, error } = await supabase.functions.invoke<LunaReply>('luna-chat', { body: v });
      if (error) {
        let code: LunaError = 'network';
        if (error instanceof FunctionsHttpError) {
          try {
            code = ((await error.context.json()) as { code?: LunaError }).code ?? 'unavailable';
          } catch {
            code = 'unavailable';
          }
        }
        throw new Error(code);
      }
      return data!;
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: lk.messages });
      qc.invalidateQueries({ queryKey: lk.quota });
    },
  });
}

export function useClaimBonus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('luna_claim_bonus');
      if (error) throw error;
      return data;
    },
    onSuccess: (q) => qc.setQueryData(lk.quota, q),
  });
}

export function useClearLuna() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data: s } = await supabase.auth.getSession();
      const { error } = await supabase.from('luna_messages').delete().eq('user_id', s.session!.user.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: lk.messages }),
  });
}

export const remaining = (q?: LunaQuota | null) => (!q ? null : q.limit == null ? Infinity : Math.max(0, q.limit - q.used));
