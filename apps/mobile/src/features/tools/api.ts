import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import type { Appointment, Contraction, KickSession, Medication, PeriEvent } from '@/types/database';

type Tables = { appointments: Appointment; kick_sessions: KickSession; contractions: Contraction; peri_events: PeriEvent; medications: Medication };
const ORDER: Record<keyof Tables, string> = { appointments: 'starts_at', kick_sessions: 'started_at', contractions: 'started_at', peri_events: 'at', medications: 'created_at' };

/** Sahibi-tek araç tabloları için ortak liste/ekle/güncelle/sil. */
export function useToolList<T extends keyof Tables>(table: T, opts: { ascending?: boolean; limit?: number } = {}) {
  return useQuery({
    queryKey: ['tool', table],
    queryFn: async (): Promise<Tables[T][]> => {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .order(ORDER[table], { ascending: opts.ascending ?? false })
        .limit(opts.limit ?? 200);
      if (error) throw error;
      return (data ?? []) as unknown as Tables[T][];
    },
  });
}

async function uid() {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) throw new Error('not authenticated');
  return id;
}

export function useToolMutations<T extends keyof Tables>(table: T) {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: ['tool', table] });
  const insert = useMutation({
    mutationFn: async (row: Partial<Tables[T]>): Promise<Tables[T]> => {
      const { data, error } = await supabase
        .from(table)
        .insert({ ...row, user_id: await uid() } as never)
        .select()
        .single();
      if (error) throw error;
      return data as unknown as Tables[T];
    },
    onSuccess: inv,
  });
  const update = useMutation({
    mutationFn: async ({ id, ...patch }: Partial<Tables[T]> & { id: string }) => {
      const { error } = await supabase.from(table).update(patch as never).eq('id' as never, id as never);
      if (error) throw error;
    },
    onSuccess: inv,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq('id' as never, id as never);
      if (error) throw error;
    },
    onSuccess: inv,
  });
  return { insert, update, remove };
}
