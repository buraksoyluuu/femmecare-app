import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addDays, parseISODate, toISODate } from '@/features/onboarding/model';
import { isNetworkError, useOutbox } from '@/features/sync/outbox';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';
import type { DailyLog, FlowLevel, Profile } from '@/types/database';

import type { Period } from './calendar';

export const qk = {
  profile: ['profile'] as const,
  periods: ['periods'] as const,
  logs: (from: string, to: string) => ['logs', from, to] as const,
  log: (date: string) => ['log', date] as const,
};

export function useProfile() {
  // Kullanıcıya bağlı anahtar: oturum değişince (anonim → yeni anonim, giriş) eski profil hiç gösterilmez.
  const uid = useAuth().session?.user.id ?? null;
  return useQuery({
    queryKey: [...qk.profile, uid],
    enabled: Boolean(uid),
    queryFn: async (): Promise<Profile | null> => {
      const { data, error } = await supabase.from('profiles').select('*').maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** Regl dönemleri. Bitişi girilmemiş (süren) dönem, ortalama süre kadar ama en fazla bugüne kadar sayılır. */
export function usePeriods(defaultLength = 5) {
  return useQuery({
    queryKey: qk.periods,
    queryFn: async (): Promise<Period[]> => {
      const { data, error } = await supabase.from('cycles').select('start_date,end_date').order('start_date');
      if (error) throw error;
      const today = toISODate(new Date());
      return (data ?? []).map((c) => {
        if (c.end_date) return { start: c.start_date, end: c.end_date };
        const assumed = toISODate(addDays(parseISODate(c.start_date), defaultLength - 1));
        return { start: c.start_date, end: assumed < today ? assumed : today };
      });
    },
  });
}

export function useLogs(from: string, to: string) {
  return useQuery({
    queryKey: qk.logs(from, to),
    queryFn: async (): Promise<DailyLog[]> => {
      const { data, error } = await supabase.from('daily_logs').select('*').gte('log_date', from).lte('log_date', to);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useLog(date: string) {
  return useQuery({
    queryKey: qk.log(date),
    queryFn: async (): Promise<DailyLog | null> => {
      const { data, error } = await supabase.from('daily_logs').select('*').eq('log_date', date).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export type LogInput = {
  date: string;
  flow: FlowLevel | null;
  entries: Record<string, number>;
  note: string | null;
  bbt: number | null;
  weight: number | null;
  water: number | null;
  intermenstrual?: boolean;
};

/** Sunucuya yaz. Oturum kullanıcısını yerel oturumdan alır (çevrimdışıyken ağ gerektirmez). */
export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function pushLog(input: LogInput): Promise<void> {
  const userId = await currentUserId();
  if (!userId) throw new Error('not authenticated');
  const { error } = await supabase.from('daily_logs').upsert(
    {
      user_id: userId,
      log_date: input.date,
      flow: input.flow,
      entries: input.entries,
      note: input.note?.trim() || null,
      bbt: input.bbt,
      weight: input.weight,
      water: input.water,
      intermenstrual: input.intermenstrual ?? false,
    },
    { onConflict: 'user_id,log_date' },
  );
  if (error) throw error;
}

/** Kayıt sonrası önbelleği iyimser güncelle (çevrimdışıyken de ekranlar yeni kaydı gösterir). */
export function applyLogToCache(qc: ReturnType<typeof useQueryClient>, input: LogInput) {
  const row = {
    log_date: input.date,
    flow: input.flow,
    entries: input.entries,
    note: input.note?.trim() || null,
    bbt: input.bbt,
    weight: input.weight,
    water: input.water,
    intermenstrual: input.intermenstrual ?? false,
  } as DailyLog;
  qc.setQueryData<DailyLog | null>(qk.log(input.date), (old) => ({ ...(old ?? ({} as DailyLog)), ...row }));
  for (const [key, list] of qc.getQueriesData<DailyLog[]>({ queryKey: ['logs'] })) {
    const [, from, to] = key as [string, string, string];
    if (!list || input.date < from || input.date > to) continue;
    const prev = list.find((l) => l.log_date === input.date);
    qc.setQueryData<DailyLog[]>(key, [...list.filter((l) => l.log_date !== input.date), { ...(prev ?? ({} as DailyLog)), ...row }]);
  }
}

/** T14: çevrimiçiyse yazar; ağ hatasında kuyruğa alır ve kaydı başarılı sayar. */
export function useSaveLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: LogInput): Promise<{ queued: boolean }> => {
      try {
        await pushLog(input);
        return { queued: false };
      } catch (e) {
        const uid = await currentUserId();
        if (!isNetworkError(e) || !uid) throw e;
        useOutbox.getState().enqueue(input, uid);
        return { queued: true };
      }
    },
    onSuccess: (res, v) => {
      applyLogToCache(qc, v);
      if (!res.queued) {
        qc.invalidateQueries({ queryKey: ['logs'] });
        qc.invalidateQueries({ queryKey: qk.log(v.date) });
      }
    },
  });
}

/** T7 kaydet: dönemleri değiştir; T11 "ara kanama" seçilen günler lekelenme kaydı olarak yazılır. */
export function useSavePeriods() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { from: string; to: string; periods: Period[]; spottingDays?: string[] }) => {
      const { error } = await supabase.rpc('save_periods', { p_from: input.from, p_to: input.to, p_periods: input.periods });
      if (error) throw error;
      if (input.spottingDays?.length) {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) throw new Error('not authenticated');
        const rows = input.spottingDays.map((d) => ({ user_id: auth.user!.id, log_date: d, flow: 'spotting' as const, intermenstrual: true }));
        const { error: e2 } = await supabase.from('daily_logs').upsert(rows, { onConflict: 'user_id,log_date' });
        if (e2) throw e2;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.periods });
      qc.invalidateQueries({ queryKey: ['logs'] });
    },
  });
}
