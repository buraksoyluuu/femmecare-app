import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { useLogs, usePeriods, useProfile } from '@/features/cycle/api';
import { streak } from '@/features/insights/model';
import { addDays, toISODate } from '@/features/onboarding/model';
import { completedCycle } from '@/features/report/model';
import { fonts, palette } from '@/theme/tokens';

/** D3 döngü özeti (hikaye formatı). ⚕️ Normal aralıklar FIGO 2018'e dayanır; tanı yerine geçmez. */
export default function CycleSummary() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const periods = usePeriods(profile.data?.avg_period_length ?? 5);
  const today = new Date();
  const logs = useLogs(toISODate(addDays(today, -90)), toISODate(today));
  const c = useMemo(() => completedCycle(periods.data ?? [], logs.data ?? [], today, 30), [periods.data, logs.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const month = c ? new Date(c.start + 'T12:00:00').toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { month: 'long' }) : '';
  const s = streak(logs.data ?? [], today);

  return (
    <SafeAreaView style={styles.screen}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} style={styles.close} hitSlop={12}>
        <Text style={styles.closeText}>✕</Text>
      </Pressable>
      {!c ? (
        <View style={styles.center}>
          <Text style={styles.title}>{t('report.summaryEmpty')}</Text>
        </View>
      ) : (
        <View style={styles.body}>
          <Text style={styles.kicker}>{t('cycleSummary.kicker', { month })}</Text>
          <Text style={styles.title}>{t('cycleSummary.title', { month })} 🎉</Text>
          <View style={styles.grid}>
            <Tile value={t('report.days', { n: c.cycleDays })} label={`${t('report.avgCycle')} · ${t(c.cycleOk ? 'cycleSummary.normal' : 'cycleSummary.check')}`} ok={c.cycleOk} />
            <Tile value={t('report.days', { n: c.periodDays })} label={`${t('report.avgPeriod')} · ${t(c.periodOk ? 'cycleSummary.normal' : 'cycleSummary.check')}`} ok={c.periodOk} />
            <Tile value={c.topSymptom ? t(`log.item.${c.topSymptom}`) : '—'} label={t('cycleSummary.topSymptom')} ok />
            <Tile value={s > 0 ? `${t('report.days', { n: s })} 🔥` : t('report.days', { n: c.loggedDays })} label={s > 0 ? t('cycleSummary.streak') : t('report.loggedDays')} ok />
          </View>
          {!c.allNormal && <Text style={styles.warn}>⚕️ {t('cycleSummary.attention')}</Text>}
          <Button label={t('cycleSummary.cta')} onPress={() => router.replace('/report')} />
          <Text style={styles.ref}>{t('cycleSummary.ref')}</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

function Tile({ value, label, ok }: { value: string; label: string; ok: boolean }) {
  return (
    <View style={[styles.tile, !ok && styles.tileWarn]}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#3B2A6B' },
  close: { alignSelf: 'flex-end', padding: 16 },
  closeText: { fontSize: 20, color: palette.white },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  body: { flex: 1, padding: 24, gap: 16, justifyContent: 'center' },
  kicker: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase' },
  title: { fontFamily: fonts.extrabold, fontSize: 24, color: palette.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 18, padding: 14, gap: 4 },
  tileWarn: { borderWidth: 1.5, borderColor: '#FFC56B' },
  tileValue: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.white },
  tileLabel: { fontFamily: fonts.medium, fontSize: 11.5, color: 'rgba(255,255,255,0.75)' },
  warn: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#FFD98A' },
  ref: { fontFamily: fonts.medium, fontSize: 10.5, color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
});
