import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToolList, useToolMutations } from '@/features/tools/api';
import { contractionStats, MIN_CONTRACTION_SEC, pregnancyInfo } from '@/features/tools/pregnancy';
import { fonts } from '@/theme/tokens';
import { useProfile } from '@/features/cycle/api';

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const REST_SHOW_SEC = 120;

/**
 * 12a/12b/12c Tam ekran sancı & kasılma sayacı (koyu tema, büyük buton).
 * ⚕️ 5-1-1 bilgilendirmesi; su gelmesi/kanama durumunda doğrudan hastane.
 */
export default function Contractions() {
  const { t } = useTranslation();
  const list = useToolList('contractions');
  const { insert, update } = useToolMutations('contractions');
  const active = list.data?.find((c) => !c.ended_at) ?? null;
  const done = (list.data ?? []).filter((c) => c.ended_at);
  const last = done[0];
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const stats = contractionStats(list.data ?? [], now);
  const lmp = useProfile().data?.pregnancy_lmp;
  const week = lmp ? pregnancyInfo(lmp, new Date(now)).week : null;
  const preterm = week != null && week < 37 && stats.count >= 4;

  const sinceEnd = last && !active ? (now - new Date(last.ended_at!).getTime()) / 1000 : null;
  const phase: 'idle' | 'running' | 'ended' = active ? 'running' : sinceEnd != null && sinceEnd < REST_SHOW_SEC ? 'ended' : 'idle';
  const clock = Math.max(0, active ? (now - new Date(active.started_at).getTime()) / 1000 : phase === 'ended' ? sinceEnd! : 0);
  const busy = insert.isPending || update.isPending;

  const press = () => {
    if (busy) return;
    if (active) update.mutate({ id: active.id, ended_at: new Date().toISOString() });
    else insert.mutate({ started_at: new Date().toISOString() });
  };

  const rows = done.slice(0, 6).map((c, i) => {
    const dur = (new Date(c.ended_at!).getTime() - new Date(c.started_at).getTime()) / 1000;
    const prev = done[i + 1];
    // Aralık: önceki kasılmanın başlangıcından bu kasılmanın başlangıcına. 2 saatten uzunsa ayrı oturumdur, gösterilmez.
    const gapSec = prev ? (new Date(c.started_at).getTime() - new Date(prev.started_at).getTime()) / 1000 : null;
    const gap = gapSec == null || gapSec > 7200 ? null : gapSec < 60 ? `${Math.round(gapSec)} ${t('tools.kegel.sec')}` : `${Math.floor(gapSec / 60)} ${t('tools.contractions.min')} ${Math.round(gapSec % 60)} ${t('tools.kegel.sec')}`;
    return { id: c.id, n: done.length - i, dur: Math.round(dur), gap, short: dur < MIN_CONTRACTION_SEC };
  });

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <Text style={styles.title}>{t('tools.contractions.fullTitle')}</Text>
            <Text style={styles.sub}>{t('tools.contractions.fullSub')}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} style={styles.close}>
            <Feather name="x" size={16} color="#FFFFFF" />
          </Pressable>
        </View>

        <Text style={styles.clock} accessibilityLiveRegion="polite">{mmss(clock)}</Text>
        <Text style={styles.state}>{t(`tools.contractions.state.${phase}`)}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={active ? t('tools.contractions.stopBig') : t('tools.contractions.startBig')}
          onPress={press}
          style={[styles.big, active ? styles.bigGreen : styles.bigRed]}
        >
          <Feather name={active ? 'square' : 'play'} size={20} color="#FFFFFF" />
          <Text style={styles.bigText}>
            {active ? t('tools.contractions.stopBig') : phase === 'ended' ? t('tools.contractions.newBig') : t('tools.contractions.startBig')}
          </Text>
        </Pressable>

        {(stats.frequent || preterm) && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/tools/contraction-summary')} style={styles.warn}>
            <Text style={styles.warnText}>⚠️ {preterm ? t('tools.contractions.preterm') : t('tools.contractions.warnShort')}</Text>
            <Feather name="chevron-right" size={16} color="#F5C451" />
          </Pressable>
        )}

        <View style={styles.history}>
          <View style={styles.historyHead}>
            <Text style={styles.historyTitle}>{t('tools.contractions.history')}</Text>
            {done.length > 0 && (
              <Pressable accessibilityRole="button" onPress={() => router.push('/tools/contraction-summary')} hitSlop={8}>
                <Text style={styles.link}>{t('tools.contractions.summaryLink')}</Text>
              </Pressable>
            )}
          </View>
          {rows.length === 0 ? (
            <Text style={styles.empty}>{t('tools.contractions.empty')}</Text>
          ) : (
            rows.map((r) => (
              <View key={r.id} style={[styles.row, r.short && { opacity: 0.5 }]}>
                <Text style={styles.rowText}>{r.short ? t('tools.contractions.rowShort', { s: r.dur }) : t('tools.contractions.rowDur', { n: r.n, s: r.dur })}</Text>
                {r.gap != null && !r.short && <Text style={styles.rowGap}>{t('tools.contractions.rowGap', { m: r.gap })}</Text>}
              </View>
            ))
          )}
        </View>
        <Text style={styles.note}>⚕️ {t(week != null && week < 20 ? 'labor.whenBodyEarly' : 'tools.contractions.note')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1B2033' },
  flex: { flex: 1 },
  body: { padding: 23, gap: 16, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#FFFFFF' },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#A9AEC0', marginTop: 4 },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#2C3247', alignItems: 'center', justifyContent: 'center' },
  clock: { marginTop: 30, fontFamily: fonts.extrabold, fontSize: 56, letterSpacing: 2, color: '#34D399', textAlign: 'center', fontVariant: ['tabular-nums'] },
  state: { fontFamily: fonts.medium, fontSize: 12.5, color: '#D5D9E4', textAlign: 'center' },
  big: { alignSelf: 'center', marginTop: 10, width: 204, height: 204, borderRadius: 102, borderWidth: 3, alignItems: 'center', justifyContent: 'center', gap: 14 },
  bigRed: { backgroundColor: '#E1344F', borderColor: '#F0506B', shadowColor: '#F0506B', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  bigGreen: { backgroundColor: '#0E6B4F', borderColor: '#34D399', shadowColor: '#34D399', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 0 } },
  bigText: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#FFFFFF', textAlign: 'center', paddingHorizontal: 24 },
  warn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#3A3530', borderColor: '#8A6A2A', borderWidth: 1, borderRadius: 14, padding: 12 },
  warnText: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: '#FFFFFF' },
  history: { marginTop: 14, backgroundColor: '#262B3E', borderRadius: 18, padding: 15, gap: 8 },
  historyHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  historyTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: '#A9AEC0' },
  link: { fontFamily: fonts.bold, fontSize: 12.5, color: '#34D399' },
  empty: { fontFamily: fonts.medium, fontSize: 12.5, color: '#A9AEC0' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#3A4058' },
  rowText: { fontFamily: fonts.medium, fontSize: 13, color: '#FFFFFF' },
  rowGap: { fontFamily: fonts.medium, fontSize: 12.5, color: '#A9AEC0' },
  note: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: '#A9AEC0' },
});
