import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { cycleDayInfo, cycleStats, effectiveSettings, predictionFor, type Period } from '@/features/cycle/calendar';
import { daysBetween, toISODate } from '@/features/onboarding/model';
import { pk } from '@/features/platform/api';
import { supabase } from '@/lib/supabase';
import type { PartnerSnapshot } from '@/types/database';

export const partnerKey = ['partner'] as const;

export function usePartner(enabled = true) {
  return useQuery({
    queryKey: partnerKey,
    enabled,
    queryFn: async (): Promise<PartnerSnapshot | null> => {
      const { data, error } = await supabase.rpc('partner_snapshot');
      if (error) throw error;
      return data;
    },
  });
}

function useInv() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: partnerKey });
    qc.invalidateQueries({ queryKey: pk.entitlements });
  };
}

export function useCreateInvite() {
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('create_partner_invite');
      if (error) throw error;
      return data;
    },
  });
}

export function useAcceptInvite() {
  const inv = useInv();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc('accept_partner_invite', { p_code: code });
      if (error) throw error;
      return data;
    },
    onSuccess: (r) => r.ok && inv(),
  });
}

export function useUnlink() {
  const inv = useInv();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('unlink_partner');
      if (error) throw error;
    },
    onSuccess: inv,
  });
}

export function useSetShare() {
  const inv = useInv();
  return useMutation({
    mutationFn: async (v: { cycle: boolean; mood: boolean; symptoms: boolean }) => {
      const { error } = await supabase.rpc('set_partner_share', { p_cycle: v.cycle, p_mood: v.mood, p_symptoms: v.symptoms });
      if (error) throw error;
    },
    onSuccess: inv,
  });
}

/** Partner görünümü için özet: sonraki regle kalan gün, faz. */
export function partnerSummary(s: PartnerSnapshot | null | undefined, today = new Date()) {
  if (!s?.cycle) return null;
  if (s.mode === 'pregnancy' && s.cycle.pregnancy_lmp) {
    const days = daysBetween(new Date(s.cycle.pregnancy_lmp + 'T12:00:00'), today);
    return { kind: 'pregnancy' as const, week: Math.floor(days / 7) };
  }
  const todayIso = toISODate(today);
  const periods: Period[] = s.cycle.periods.map((p) => ({ start: p.start, end: p.end ?? p.start }));
  if (!periods.length) return null;
  const base = { cycleLength: s.cycle.avg_cycle_length ?? 28, periodLength: s.cycle.avg_period_length ?? 5, regularity: s.cycle.regularity ?? 'unsure' };
  const pred = predictionFor(periods, base, today);
  const len = effectiveSettings(cycleStats(periods), base).cycleLength;
  const info = cycleDayInfo(todayIso, periods, len);
  const inPeriod = info?.phase === 'menstrual';
  return {
    kind: 'cycle' as const,
    phase: info?.phase ?? null,
    inPeriod,
    daysToPeriod: pred.kind === 'none' ? null : daysBetween(today, pred.kind === 'range' ? pred.nextPeriodFrom : pred.nextPeriod),
    range: pred.kind === 'range',
  };
}
