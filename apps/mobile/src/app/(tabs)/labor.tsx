import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useToolList } from '@/features/tools/api';
import { contractionStats } from '@/features/tools/pregnancy';
import { fonts, palette } from '@/theme/tokens';

type To = '/tools/contractions' | '/tools/kicks' | '/tools/kegel' | '/tools/appointments' | '/(tabs)/relief';

/** 08 Gebelik · Sancı & Egzersiz sekmesi: sancı sayacı özeti, tekme sayacı, Kegel, nefes. ⚕️ 5-1-1 kuralı genel bilgidir. */
export default function LaborTab() {
  const { t } = useTranslation();
  const contractions = useToolList('contractions', { limit: 60 });
  const kicks = useToolList('kick_sessions', { limit: 5 });
  const s = contractionStats(contractions.data ?? []);
  const lastKick = kicks.data?.[0];
  const mm = (sec: number | null) => (sec == null ? '—' : `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScreenHeader title={t('labor.title')} noBack />
      <ScrollView contentContainerStyle={styles.body}>
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/contractions')} style={styles.hero}>
          <Text style={styles.heroKicker}>⏱️ {t('tools.contractions.title')}</Text>
          <Text style={styles.heroTitle}>{t('labor.lastHour', { count: s.count })}</Text>
          <View style={styles.heroRow}>
            <Stat label={t('labor.avgDuration')} value={mm(s.avgDurationSec)} />
            <Stat label={t('labor.avgInterval')} value={mm(s.avgIntervalSec)} />
          </View>
          <Text style={styles.heroBtn}>{t('labor.start')}</Text>
        </Pressable>
        {s.rule511 && (
          <View style={styles.alert}>
            <Text style={styles.alertText}>🚨 {t('labor.rule511')}</Text>
          </View>
        )}

        <Card emoji="👣" title={t('tools.kicks.title')} sub={lastKick ? t('labor.lastKicks', { n: lastKick.kicks }) : t('tools.kicks.sub')} to="/tools/kicks" />
        <Card emoji="🌸" title={t('tools.kegel.title')} sub={t('tools.kegel.sub')} to="/tools/kegel" />
        <Card emoji="🌬️" title={t('labor.breathTitle')} sub={t('labor.breathSub')} to="/(tabs)/relief" />
        <Card emoji="🗓️" title={t('tools.appointments.title')} sub={t('tools.appointments.sub')} to="/tools/appointments" />

        <View style={styles.info}>
          <Text style={styles.infoTitle}>{t('labor.whenTitle')}</Text>
          <Text style={styles.infoText}>{t('labor.whenBody')}</Text>
        </View>
        <Text style={styles.disclaimer}>⚕️ {t('tools.pregnancy.disclaimer')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function Card({ emoji, title, sub, to }: { emoji: string; title: string; sub: string; to: To }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(to)} style={styles.card}>
      <Text style={{ fontSize: 24 }}>{emoji}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSub}>{sub}</Text>
      </View>
      <Text style={styles.cardTitle}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 10, paddingBottom: 40 },
  hero: { backgroundColor: '#6E4BC2', borderRadius: 22, padding: 18, gap: 10 },
  heroKicker: { fontFamily: fonts.bold, fontSize: 12, color: 'rgba(255,255,255,0.85)' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.white },
  heroRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, padding: 10 },
  statLabel: { fontFamily: fonts.medium, fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  statValue: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.white },
  heroBtn: { textAlign: 'center', fontFamily: fonts.extrabold, fontSize: 14, color: '#6E4BC2', backgroundColor: palette.white, borderRadius: 14, paddingVertical: 12, overflow: 'hidden' },
  alert: { backgroundColor: '#FDE2E2', borderRadius: 14, padding: 12 },
  alertText: { fontFamily: fonts.bold, fontSize: 12.5, color: '#A12A2A' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 16, padding: 14 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  cardSub: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink500 },
  info: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14, gap: 4 },
  infoTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  infoText: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 18, color: palette.ink700 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500, textAlign: 'center' },
});
