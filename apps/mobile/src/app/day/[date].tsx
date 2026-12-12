import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { Chip } from '@/components/fc/Chip';
import { useLog, usePeriods, useProfile, useSavePeriods } from '@/features/cycle/api';
import { cycleDayInfo, cycleStats, effectiveSettings, periodDaySet, predictedDays, predictionFor } from '@/features/cycle/calendar';
import { addDays, parseISODate, toISODate } from '@/features/onboarding/model';
import { fonts, palette, radius } from '@/theme/tokens';

/** Gün detayı (T2–T6): geçmiş gün kayıtlı/kayıtsız, süren regl, gelecek gün tahmini. */
export default function DaySheet() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);
  const isFuture = date > todayIso;

  const profile = useProfile();
  const base = {
    cycleLength: profile.data?.avg_cycle_length ?? 28,
    periodLength: profile.data?.avg_period_length ?? 5,
    regularity: profile.data?.regularity ?? 'unsure',
  };
  const periods = usePeriods(base.periodLength);
  const log = useLog(date);
  const savePeriods = useSavePeriods();

  const list = periods.data ?? [];
  const settings = effectiveSettings(cycleStats(list), base);
  // Faz / döngü günü yalnızca döngü modlarında anlamlı (perimenopoz ve gebelikte gösterilmez).
  const cycleMode = !profile.data?.mode || profile.data.mode === 'cycle' || profile.data.mode === 'ttc';
  const info = cycleMode ? cycleDayInfo(date, list, settings.cycleLength) : null;
  const predicted = predictedDays(predictionFor(list, base, today), settings.periodLength);
  const isPeriodDay = periodDaySet(list).has(date);

  const title = new Date(date + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', weekday: 'long' });
  const l = log.data;
  const entries = Object.entries(l?.entries ?? {}).filter(([k]) => !k.startsWith('m.'));

  const markStart = () => {
    const end = toISODate(addDays(parseISODate(date), settings.periodLength - 1));
    const capped = end > todayIso ? todayIso : end;
    savePeriods.mutate({ from: date, to: capped, periods: [{ start: date, end: capped }] }, { onSuccess: () => router.back() });
  };

  return (
    <ScrollView contentContainerStyle={styles.body}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('day.close')} hitSlop={12} onPress={() => router.back()}>
          <Feather name="x" size={18} color={palette.ink600} />
        </Pressable>
      </View>

      <View style={styles.chips}>
        {info && !isFuture && <Chip label={t(`day.phase.${info.phase}`)} tone="purple" />}
        {info && !isFuture && <Chip label={t('day.cycleDay', { n: info.cycleDay })} />}
        {isFuture && predicted.period.has(date) && <Chip label={t('day.predictedPeriod')} tone="purple" />}
        {isFuture && predicted.fertile.has(date) && <Chip label={t('day.predictedFertile')} tone="purple" />}
        {isFuture && info && <Chip label={t('day.predictedCycleDay', { n: info.cycleDay })} />}
      </View>

      {isFuture && (
        <>
          <Text style={styles.muted}>{t('day.futureInfo')}</Text>
          <Button label={t('day.addAppointment')} kind="outline" onPress={() => router.replace('/tools/appointments')} />
        </>
      )}

      {!isFuture && (
        <>
          {l?.flow && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('day.flow')}</Text>
              <Text style={styles.value}>{t(`log.flowLevel.${l.flow}`)}</Text>
            </View>
          )}
          {entries.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('day.entries')}</Text>
              <View style={styles.chips}>
                {entries.map(([id, sev]) => (
                  <Chip key={id} label={`${t(`log.item.${id}`)}${sev > 1 ? ` · ${sev}` : ''}`} selected />
                ))}
              </View>
            </View>
          )}
          {l?.note ? (
            <View style={styles.section}>
              <Text style={styles.label}>{t('day.note')}</Text>
              <View style={styles.note}>
                <Text style={styles.noteText}>{l.note}</Text>
              </View>
            </View>
          ) : null}
          {!l && !log.isLoading && <Text style={styles.muted}>{t('day.noLog')}</Text>}

          <View style={styles.actions}>
            {!isPeriodDay && (
              <View style={styles.flex}>
                <Button label={t('day.periodStarted')} kind="outline" onPress={markStart} loading={savePeriods.isPending} />
              </View>
            )}
            <View style={styles.flex}>
              <Button label={t(l ? 'day.editLog' : 'day.addLog')} onPress={() => router.replace({ pathname: '/log/[date]', params: { date } })} />
            </View>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 20, gap: 14, backgroundColor: palette.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  section: { gap: 8 },
  label: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  value: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.rose700 },
  note: { backgroundColor: '#F6F7FA', borderRadius: radius.md, padding: 12 },
  noteText: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink800 },
  muted: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink500 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  flex: { flex: 1 },
});
