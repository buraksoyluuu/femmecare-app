import { features } from '@/config/features';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { Redirect, useLocalSearchParams } from 'expo-router';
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
const MAX_DOC_BYTES = 10 * 1024 * 1024;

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
  const params = useLocalSearchParams<{ topic?: string; prefill?: string }>();
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>(() => ((TOPICS as readonly string[]).includes(params.topic ?? '') ? (params.topic as (typeof TOPICS)[number]) : 'cycle'));
  const [body, setBody] = useState(() => params.prefill ?? '');
  const [ctx, setCtx] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [safety, setSafety] = useState(false);
  const [files, setFiles] = useState<DocumentPicker.DocumentPickerAsset[]>([]);
  const [docsOk, setDocsOk] = useState(false);
  const pickFiles = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png', 'image/heic'], multiple: true, copyToCacheDirectory: true });
    if (r.canceled) return;
    const ok = r.assets.filter((a) => (a.size ?? 0) <= MAX_DOC_BYTES);
    if (ok.length < r.assets.length) setErr(t('expert.docs.tooBig'));
    setFiles((f) => [...f, ...ok].slice(0, 3));
  };
  const ask = useMutation({
    mutationFn: async () => {
      const p = profile.data;
      const context = ctx && p ? { mode: p.mode, avg_cycle_length: p.avg_cycle_length, avg_period_length: p.avg_period_length, regularity: p.regularity, birth_year: p.birth_year } : {};
      const { data, error } = await supabase.rpc('ask_expert', { p_topic: topic, p_body: body.trim(), p_context: context });
      if (error) throw error;
      // E5/I2: belgeler özel klasöre yüklenir ve soruya bağlanır.
      if (data.ok && data.id && files.length && docsOk) {
        const { data: s } = await supabase.auth.getSession();
        const uid = s.session!.user.id;
        const paths: string[] = [];
        for (const f of files) {
          const path = `${uid}/${data.id}/${Date.now()}-${f.name.replace(/[^\w.-]/g, '_').slice(-60)}`;
          const bytes = await (await fetch(f.uri)).arrayBuffer();
          const up = await supabase.storage.from('expert-docs').upload(path, bytes, { contentType: f.mimeType ?? 'application/octet-stream' });
          if (!up.error) paths.push(path);
        }
        if (paths.length) await supabase.rpc('attach_expert_docs' as never, { p_id: data.id, p_paths: paths } as never);
      }
      return data;
    },
    onSuccess: (r) => {
      if (!r.ok) {
        if (r.code === 'pro_required') return openPaywall('profile');
        if (r.code === 'account_required') return openAccountGate('pro');
        return setErr(t(`expert.err.${r.code}`));
      }
      setBody('');
      setFiles([]);
      setDocsOk(false);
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

  if (!features.expert) return <Redirect href="/(tabs)/today" />;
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
                <Pressable key={tp} accessibilityRole="radio" accessibilityState={{ selected: topic === tp }} aria-selected={topic === tp} onPress={() => setTopic(tp)} style={[styles.chip, topic === tp && styles.chipOn]}>
                  <Text style={[styles.chipText, topic === tp && styles.chipTextOn]}>{t(`expert.topics.${tp}`)}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput value={body} onChangeText={setBody} multiline maxLength={1500} placeholder={t('expert.placeholder')} placeholderTextColor={palette.ink500} style={styles.input} />
            <View style={styles.switchRow}>
              <Text style={styles.text}>{t('expert.attach')}</Text>
              <Switch value={ctx} onValueChange={setCtx} />
            </View>
            {features.expertDocs && (
            <Pressable accessibilityRole="button" onPress={pickFiles} style={styles.docs} disabled={files.length >= 3}>
              <Text style={styles.text}>📎 {t('expert.docs.add')}</Text>
              <Text style={styles.docsHint}>{t('expert.docs.hint')}</Text>
            </Pressable>
            )}
            {files.map((f, i) => (
              <View key={f.uri} style={styles.switchRow}>
                <Text style={[styles.text, { flex: 1 }]} numberOfLines={1}>📄 {f.name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => setFiles(files.filter((_, j) => j !== i))}>
                  <Text style={styles.docsHint}>✕</Text>
                </Pressable>
              </View>
            ))}
            {files.length > 0 && (
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: docsOk }} aria-checked={docsOk} onPress={() => setDocsOk(!docsOk)} hitSlop={8} style={[styles.consentRow, docsOk && styles.consentRowOn]}>
                <View style={[styles.consentBox, docsOk && styles.consentBoxOn]}>{docsOk && <Text style={styles.consentTick}>✓</Text>}</View>
                <Text style={styles.consentText}>{t('expert.docs.consent')}</Text>
              </Pressable>
            )}
            {err && <Text style={styles.err}>{err}</Text>}
            <Button label={t('expert.send')} onPress={() => ask.mutate()} loading={ask.isPending} disabled={left === 0 || body.trim().length < 20 || (files.length > 0 && !docsOk)} />
          </View>
        )}
        {list.data?.map((x) => (
          <View key={x.id} style={styles.card}>
            <Text style={styles.muted}>
              {t(`expert.topics.${x.topic}`)} · {new Date(x.created_at).toLocaleDateString(locale)}
            </Text>
            <Text style={styles.text}>{x.body}</Text>
            {x.attachments?.length ? <Text style={styles.docsHint}>📎 {t('expert.docs.attached', { count: x.attachments.length })}</Text> : null}
            {x.answer ? (
              <View style={styles.answer}>
                <Text style={styles.answerBy}>👩‍⚕️ {x.answered_by}</Text>
                <Text style={styles.text}>{x.answer}</Text>
                <Text style={styles.muted}>⚕️ {t('expert.disclaimer')}</Text>
                <Text style={styles.muted}>{t('expert.privacy')}</Text>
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
  docs: { borderWidth: 1, borderStyle: 'dashed', borderColor: palette.ink300, borderRadius: 12, padding: 12, gap: 2 },
  docsHint: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  warn: { backgroundColor: palette.rose100, borderRadius: 14, padding: 12 },
  warnText: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 19, color: palette.red600 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 10 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  text: { fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 21, color: palette.ink700, flexShrink: 1 },
  muted: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: palette.sand },
  chipOn: { backgroundColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  input: { backgroundColor: palette.sand, borderRadius: 14, padding: 12, minHeight: 120, textAlignVertical: 'top', fontFamily: fonts.medium, fontSize: 15, color: palette.ink800 },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: '#E3E5EC', backgroundColor: palette.white },
  consentRowOn: { borderColor: palette.rose500, backgroundColor: '#FDF1F3' },
  consentBox: { width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: palette.rose500, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.white },
  consentBoxOn: { backgroundColor: palette.rose500 },
  consentTick: { color: palette.white, fontSize: 16, fontFamily: fonts.bold, lineHeight: 18 },
  consentText: { flex: 1, fontFamily: fonts.medium, fontSize: 14.5, lineHeight: 20, color: palette.ink800 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  err: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.red600 },
  answer: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12, gap: 6 },
  answerBy: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.violet600 },
  pending: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.violet600 },
});
