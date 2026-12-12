import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import type { LunaMessage, LunaPrompt, LunaQuota, TrackingMode } from '@/types/database';

export const lk = {
  messages: ['luna', 'messages'] as const,
  thread: (id: string | null) => ['luna', 'messages', id ?? 'legacy'] as const,
  threads: ['luna', 'messages', 'threads'] as const,
  quota: ['luna', 'quota'] as const,
  prompts: (locale: string, mode: string) => ['luna', 'prompts', locale, mode] as const,
};

/** Seçili sohbetin mesajları (thread null = eski tek sohbet). */
export function useLunaMessages(thread: string | null) {
  return useQuery({
    queryKey: lk.thread(thread),
    queryFn: async (): Promise<LunaMessage[]> => {
      let q = supabase.from('luna_messages').select('*');
      q = thread ? q.eq('thread_id', thread) : q.is('thread_id', null);
      const { data, error } = await q.order('id', { ascending: false }).limit(60);
      if (error) throw error;
      return (data ?? []).reverse();
    },
  });
}

export type LunaThread = { id: string | null; title: string; preview: string; at: string };

/** L7 sohbet listesi: her sohbetin ilk sorusu başlık, son yanıtı önizleme. */
export function useLunaThreads() {
  return useQuery({
    queryKey: lk.threads,
    queryFn: async (): Promise<LunaThread[]> => {
      const { data, error } = await supabase.from('luna_messages').select('thread_id, role, content, created_at').order('id', { ascending: true }).limit(1000);
      if (error) throw error;
      const map = new Map<string, LunaThread>();
      for (const m of (data ?? []) as { thread_id: string | null; role: string; content: string; created_at: string }[]) {
        const k = m.thread_id ?? 'legacy';
        const cur = map.get(k) ?? { id: m.thread_id, title: '', preview: '', at: m.created_at };
        if (!cur.title && m.role === 'user') cur.title = m.content.slice(0, 60);
        if (m.role === 'assistant') cur.preview = m.content.slice(0, 80);
        cur.at = m.created_at;
        map.set(k, cur);
      }
      return [...map.values()].sort((a, b) => b.at.localeCompare(a.at));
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

export type LunaError = 'limit' | 'too_long' | 'unavailable' | 'auth' | 'network' | 'model_error' | 'consent';
export type LunaReply = { reply: string; safety?: boolean; saved?: boolean; cached?: boolean };

export function useAskLuna() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (v: { message: string; locale: 'tr' | 'en'; thread_id: string | null; /** Hazır öneri sorusu: sunucu önbellekten yanıtlar. */ template?: string }): Promise<LunaReply> => {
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

/** Tek sohbeti siler (L7 kaydırıp sil / çöp kutusu). */
export function useClearLuna() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (thread: string | null) => {
      const { data: s } = await supabase.auth.getSession();
      let q = supabase.from('luna_messages').delete().eq('user_id', s.session!.user.id);
      q = thread ? q.eq('thread_id', thread) : q.is('thread_id', null);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: lk.messages }),
  });
}

export const remaining = (q?: LunaQuota | null) => (!q ? null : q.limit == null ? Infinity : Math.max(0, q.limit - q.used));
