import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SafetySheet } from '@/features/community/ui';
import { useProfile } from '@/features/cycle/api';
import { useIsAccount } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { openAccountGate } from '@/lib/gate';
import { supabase } from '@/lib/supabase';
import { fonts, palette } from '@/theme/tokens';
import type { ExpertQuestion } from '@/types/database';

const TOPICS = ['cycle', 'symptom', 'fertility', 'pregnancy', 'perimenopause', 'other'] as const;

/** Uzmana sor (PRO, ayda 2) · K3 "Doktora / Ebeye sor". ⚕️ Yanıt muayene yerine geçmez; acil durumda 112. */
export default function Expert() {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const account = useIsAccount();
  const profile = useProfile();
  const quota = useQuery({
    queryKey: ['expert', 'quota'],
    enabled: account,
    queryFn: async () => (await supabase.rpc('expert_quota')).data!,
  });
  const list = useQuery({
    queryKey: ['expert', 'list'],
    enabled: account,
    queryFn: async (): Promise<ExpertQuestion[]> => {
      const { data, error } = await supabase.from('expert_questions').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('cycle');
  const [body, setBody] = useState('');
  const [ctx, setCtx] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [safety, setSafety] = useState(false);
  const ask = useMutation({
    mutationFn: async () => {
      const p = profile.data;
      const context = ctx && p ? { mode: p.mode, avg_cycle_length: p.avg_cycle_length, avg_period_length: p.avg_period_length, regularity: p.regularity, birth_year: p.birth_year } : {};
      const { data, error } = await supabase.rpc('ask_expert', { p_topic: topic, p_body: body.trim(), p_context: context });
      if (error) throw error;
      return data;
    },
    onSuccess: (r) => {
      if (!r.ok) {
        if (r.code === 'pro_required') return openPaywall('profile');
        if (r.code === 'account_required') return openAccountGate('pro');
        return setErr(t(`expert.err.${r.code}`));
      }
      setBody('');
      if (r.crisis) setSafety(true);
      qc.invalidateQueries({ queryKey: ['expert'] });
    },
    onError: () => setErr(t('community.error')),
  });

  useEffect(() => {
    list.data?.filter((q) => q.answer && !q.seen_at).forEach((q) => void supabase.rpc('mark_expert_seen', { p_id: q.id }));
  }, [list.data]);

  const q = quota.data;
  const left = q ? Math.max(0, q.limit - q.used) : 0;
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('expert.title')} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.warn}>
          <Text style={styles.warnText}>🚨 {t('expert.emergency')}</Text>
        </View>
        {!account ? (
          <Button label={t('community.createAccount')} onPress={() => openAccountGate('pro')} />
        ) : !q?.pro ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>👩‍⚕️ {t('expert.proTitle')}</Text>
            <Text style={styles.text}>{t('expert.proBody')}</Text>
            <Button label={t('profile.getPro')} onPress={() => openPaywall('profile')} />
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('expert.ask')}</Text>
            <Text style={styles.muted}>{t('expert.left', { n: left })}</Text>
            <View style={styles.row}>
              {TOPICS.map((tp) => (
                <Pressable key={tp} accessibilityRole="radio" accessibilityState={{ selected: topic === tp }} onPress={() => setTopic(tp)} style={[styles.chip, topic === tp && styles.chipOn]}>
                  <Text style={[styles.chipText, topic === tp && styles.chipTextOn]}>{t(`expert.topics.${tp}`)}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput value={body} onChangeText={setBody} multiline maxLength={1500} placeholder={t('expert.placeholder')} placeholderTextColor={palette.ink500} style={styles.input} />
            <View style={styles.switchRow}>
              <Text style={styles.text}>{t('expert.attach')}</Text>
              <Switch value={ctx} onValueChange={setCtx} />
            </View>
            {err && <Text style={styles.err}>{err}</Text>}
            <Button label={t('expert.send')} onPress={() => ask.mutate()} loading={ask.isPending} disabled={left === 0 || body.trim().length < 20} />
          </View>
        )}
        {list.data?.map((x) => (
          <View key={x.id} style={styles.card}>
            <Text style={styles.muted}>
              {t(`expert.topics.${x.topic}`)} · {new Date(x.created_at).toLocaleDateString(locale)}
            </Text>
            <Text style={styles.text}>{x.body}</Text>
            {x.answer ? (
              <View style={styles.answer}>
                <Text style={styles.answerBy}>👩‍⚕️ {x.answered_by}</Text>
                <Text style={styles.text}>{x.answer}</Text>
                <Text style={styles.muted}>⚕️ {t('expert.disclaimer')}</Text>
              </View>
            ) : (
              <Text style={styles.pending}>⏳ {t('expert.waiting')}</Text>
            )}
          </View>
        ))}
      </ScrollView>
      <SafetySheet visible={safety} onClose={() => setSafety(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  warn: { backgroundColor: palette.rose100, borderRadius: 14, padding: 12 },
  warnText: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 17, color: palette.red600 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 10 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  text: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink700, flexShrink: 1 },
  muted: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: palette.sand },
  chipOn: { backgroundColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  input: { backgroundColor: palette.sand, borderRadius: 14, padding: 12, minHeight: 120, textAlignVertical: 'top', fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink800 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  err: { fontFamily: fonts.semibold, fontSize: 12, color: palette.red600 },
  answer: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12, gap: 6 },
  answerBy: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.violet600 },
  pending: { fontFamily: fonts.semibold, fontSize: 12, color: palette.violet600 },
});
