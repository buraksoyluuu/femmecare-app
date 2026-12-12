import { features } from '@/config/features';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToolList, useToolMutations } from '@/features/tools/api';
import { contractionSec, contractionStats, MIN_CONTRACTION_SEC, pregnancyInfo } from '@/features/tools/pregnancy';
import { fonts } from '@/theme/tokens';
import { useProfile } from '@/features/cycle/api';

/** E7 Sancı özeti & uyarı. ⚕️ Bilgi tıbbi tavsiye değildir; kanama/su gelmesinde doğrudan hastane. */
export default function ContractionSummary() {
  const { t } = useTranslation();
  const list = useToolList('contractions');
  const { remove } = useToolMutations('contractions');
  const [now] = useState(() => Date.now());
  const s = contractionStats(list.data ?? [], now);
  const lmp = useProfile().data?.pregnancy_lmp;
  const week = lmp ? pregnancyInfo(lmp, new Date(now)).week : null;
  // ⚕️ 37. haftadan önce düzenli kasılma → erken doğum uyarısı (süre kuralı beklenmez)
  const preterm = week != null && week < 37 && s.count >= 4;
  // Özet ve paylaşım, sayaç ekranıyla aynı kuralı izler: 20 sn altı kayıtlar sayılmaz.
  const done = (list.data ?? []).filter((c) => c.ended_at && contractionSec(c) >= MIN_CONTRACTION_SEC);
  const rows = done.slice(0, 8).map((c, i) => {
    const dur = (new Date(c.ended_at!).getTime() - new Date(c.started_at).getTime()) / 1000;
    const prev = done[i + 1];
    const gapSec = prev ? (new Date(c.started_at).getTime() - new Date(prev.started_at).getTime()) / 1000 : null;
    return { id: c.id, n: done.length - i, dur: Math.round(dur), gap: gapSec == null || gapSec > 7200 ? null : fmtGap(gapSec) };
  });
  const fmtGap = (sec: number) => (sec < 60 ? `${Math.round(sec)} ${t('tools.contractions.secShort')}` : `${Math.floor(sec / 60)} ${t('tools.contractions.minShort')} ${Math.round(sec % 60)} ${t('tools.contractions.secShort')}`);
  const avgDur = s.avgDurationSec == null ? '—' : `${Math.round(s.avgDurationSec)} ${t('tools.contractions.secShort')}`;
  const avgInt = s.avgIntervalSec == null ? '—' : fmtGap(s.avgIntervalSec);
  const report = [
    t('tools.contractions.reportHead', { n: s.count }),
    `${t('tools.contractions.avgDuration')}: ${avgDur} · ${t('tools.contractions.avgInterval')}: ${avgInt}`,
    ...rows.map((r) => `${t('tools.contractions.rowDur', { n: r.n, s: r.dur })}${r.gap != null ? ` · ${t('tools.contractions.rowGap', { m: r.gap })}` : ''}`),
  ].join('\n');

  const reset = () =>
    Alert.alert(t('tools.contractions.resetTitle'), t('tools.contractions.resetBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tools.contractions.reset'),
        style: 'destructive',
        onPress: async () => {
          for (const c of list.data ?? []) await remove.mutateAsync(c.id);
          router.back();
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.head}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{t('tools.contractions.summaryTitle')}</Text>
            <Text style={styles.sub}>{t('tools.contractions.summarySub', { n: s.count })}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} style={styles.close}>
            <Feather name="x" size={16} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.stats}>
          <Stat value={String(s.count)} label={t('tools.contractions.countLabel')} />
          <Stat value={avgDur} label={t('tools.contractions.avgDuration')} />
          <Stat value={avgInt} label={t('tools.contractions.avgInterval')} />
        </View>

        {(s.frequent || preterm) && (
          <View style={styles.warn}>
            <View style={styles.warnRow}>
              <View style={styles.bang}>
                <Text style={styles.bangText}>!</Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.warnTitle}>{t('tools.contractions.warnTitle')}</Text>
                <Text style={styles.warnBody}>{preterm ? t('tools.contractions.preterm') : s.rule511 ? t('tools.contractions.rule511') : t('tools.contractions.warnBody')}</Text>
              </View>
            </View>
            <Text style={styles.warnNote}>{t('tools.contractions.notAdvice')}</Text>
          </View>
        )}

        <Text style={styles.section}>{t('tools.contractions.recent')}</Text>
        <View style={styles.table}>
          <View style={styles.tr}>
            <Text style={[styles.th, styles.c1]}>#</Text>
            <Text style={[styles.th, styles.c2]}>{t('tools.contractions.colDur')}</Text>
            <Text style={[styles.th, styles.c3]}>{t('tools.contractions.colGap')}</Text>
          </View>
          {rows.map((r) => (
            <View key={r.id} style={styles.tr}>
              <Text style={[styles.td, styles.c1]}>{t('tools.contractions.nth', { n: r.n })}</Text>
              <Text style={[styles.td, styles.c2, styles.green]}>{r.dur} {t('tools.contractions.secShort')}</Text>
              <Text style={[styles.td, styles.c3]}>{r.gap ?? '—'}</Text>
            </View>
          ))}
          {rows.length === 0 && <Text style={styles.td}>{t('tools.contractions.empty')}</Text>}
        </View>

        {features.expert && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/expert', params: { topic: 'pregnancy', prefill: report } })}
          style={styles.primary}
        >
          <Text style={styles.primaryText}>{t('tools.contractions.toDoctor')}</Text>
        </Pressable>
        )}
        <View style={styles.row}>
          <Pressable accessibilityRole="button" onPress={() => Share.share({ message: report })} style={styles.secondary}>
            <Text style={styles.secondaryText}>{t('tools.contractions.toPartner')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={!list.data?.length} onPress={reset} style={styles.secondary}>
            <Text style={styles.secondaryText}>{t('tools.contractions.reset')}</Text>
          </Pressable>
        </View>
        <Text style={styles.note}>⚕️ {t(week != null && week < 20 ? 'labor.whenBodyEarly' : 'tools.contractions.note')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1B2033' },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 8, paddingTop: 10 },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: '#FFFFFF' },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#A9AEC0', marginTop: 4 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#2C3247', alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: '#262B3E', borderRadius: 18, paddingVertical: 16, alignItems: 'center', gap: 6 },
  statValue: { fontFamily: fonts.extrabold, fontSize: 20, color: '#34D399' },
  statLabel: { fontFamily: fonts.medium, fontSize: 12.5, color: '#A9AEC0' },
  warn: { backgroundColor: '#3A3530', borderColor: '#8A6A2A', borderWidth: 1, borderRadius: 22, padding: 15, gap: 10 },
  warnRow: { flexDirection: 'row', gap: 12 },
  bang: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#6A5530', alignItems: 'center', justifyContent: 'center' },
  bangText: { fontFamily: fonts.extrabold, fontSize: 14, color: '#F5C451' },
  warnTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#FFFFFF' },
  warnBody: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: '#E5E7EE' },
  warnNote: { fontFamily: fonts.medium, fontSize: 12.5, color: '#A9AEC0' },
  section: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#FFFFFF', marginTop: 4, paddingHorizontal: 8 },
  table: { backgroundColor: '#262B3E', borderRadius: 18, padding: 15, gap: 0 },
  tr: { flexDirection: 'row', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#3A4058' },
  th: { fontFamily: fonts.bold, fontSize: 12.5, color: '#A9AEC0' },
  td: { fontFamily: fonts.medium, fontSize: 12.5, color: '#FFFFFF' },
  green: { fontFamily: fonts.extrabold, color: '#34D399' },
  c1: { flex: 1.1 },
  c2: { flex: 1.4 },
  c3: { flex: 0.6 },
  primary: { height: 46, borderRadius: 18, backgroundColor: '#E1566E', alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#FFFFFF' },
  row: { flexDirection: 'row', gap: 12 },
  secondary: { flex: 1, height: 40, borderRadius: 16, backgroundColor: '#454B5E', borderWidth: 1, borderColor: '#8D93A6', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#FFFFFF' },
  note: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: '#A9AEC0' },
});
