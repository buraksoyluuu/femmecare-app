import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useToolList, useToolMutations } from '@/features/tools/api';
import { useIsPro } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { periAnalysis, sleepSummary, splitTags, TRIGGERS, weeklyCounts } from '@/features/tools/peri';
import { HotFlashDetailSheet, MorningCheck } from '@/features/tools/PeriQuick';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { toISODate } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

/** PM1–PM6 perimenopoz günlük araçları: sıcak basması zamanlayıcı, gece terlemesi, tetikleyiciler, haftalık eğilim. ⚕️ */
export default function PeriTools() {
  const { t, i18n } = useTranslation();
  const events = useToolList('peri_events');
  const { insert } = useToolMutations('peri_events');
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [intensity, setIntensity] = useState(2);
  const [trigger, setTrigger] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ id: string; at: string } | null>(null);
  const [morningDone, setMorningDone] = useState(true);
  const todayIso = toISODate(new Date());
  useEffect(() => {
    void AsyncStorage.getItem('fc.peri.morning').then((d) => setMorningDone(d === todayIso || new Date().getHours() >= 14));
  }, [todayIso]);
  const quickHot = async () => {
    const at = new Date().toISOString();
    const row = await insert.mutateAsync({ kind: 'hot_flash', at, intensity: 2 });
    setDetail({ id: row.id, at });
  };
  useEffect(() => {
    if (!start) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [start]);

  const pro = useIsPro();
  const analysis = periAnalysis(events.data ?? []);
  const weeks = weeklyCounts(events.data ?? [], 8);
  const sleep = sleepSummary(events.data ?? []);
  const todayHot = (events.data ?? []).filter((e) => e.kind === 'hot_flash' && e.at.slice(0, 10) === todayIso).length;
  const max = Math.max(1, ...weeks.map((w) => w.hot + w.sweat));
  const elapsed = start ? Math.floor((now - start) / 1000) : 0;
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';

  const finish = () => {
    if (!start) return;
    insert.mutate({ kind: 'hot_flash', at: new Date(start).toISOString(), duration_sec: Math.max(1, Math.round((Date.now() - start) / 1000)), intensity, trigger_tag: trigger });
    setStart(null);
    setTrigger(null);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.peri.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('tools.peri.quick.today', { count: todayHot })}</Text>
          <View style={styles.row}>
            <Button style={{ flex: 1 }} label={`🔥 ${t('tools.peri.quick.plusOne')}`} onPress={quickHot} loading={insert.isPending} />
            <Button
              style={{ flex: 1 }}
              kind="light"
              label={`💦 ${t('tools.peri.nightSweat')}`}
              onPress={() => insert.mutate({ kind: 'night_sweat', at: new Date().toISOString(), intensity: 2 })}
            />
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/cooling')} style={styles.cool}>
          <Text style={{ fontSize: 22 }}>🧊</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{t('tools.peri.cool.cta')}</Text>
            <Text style={styles.legend}>{t('tools.peri.cool.ctaSub')}</Text>
          </View>
          <Text style={styles.cardTitle}>›</Text>
        </Pressable>
        {!morningDone && (
          <MorningCheck
            onDone={() => {
              setMorningDone(true);
              void AsyncStorage.setItem('fc.peri.morning', todayIso);
            }}
          />
        )}
        {sleep.nights > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>😴 {t('tools.peri.morning.summaryTitle')}</Text>
            <Text style={styles.legend}>{t('tools.peri.morning.summary', { nights: sleep.nights, q: sleep.avgQuality ?? '-', sweaty: sleep.sweatyNights })}</Text>
          </View>
        )}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>⏱️ {t('tools.peri.timerTitle')}</Text>
          {start ? (
            <>
              <Text style={styles.timer}>{`${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`}</Text>
              <Text style={styles.label}>{t('tools.peri.intensity')}</Text>
              <View style={styles.row}>
                {[1, 2, 3].map((l) => (
                  <Pressable key={l} accessibilityRole="radio" accessibilityState={{ selected: intensity === l }} onPress={() => setIntensity(l)} style={[styles.chip, intensity === l && styles.chipOn]}>
                    <Text style={[styles.chipText, intensity === l && styles.chipTextOn]}>{t(`log.severity.l${l}`)}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.label}>{t('tools.peri.trigger')}</Text>
              <View style={styles.row}>
                {TRIGGERS.map((g) => (
                  <Pressable key={g} accessibilityRole="radio" accessibilityState={{ selected: trigger === g }} onPress={() => setTrigger(trigger === g ? null : g)} style={[styles.chip, trigger === g && styles.chipOn]}>
                    <Text style={[styles.chipText, trigger === g && styles.chipTextOn]}>{t(`tools.peri.triggers.${g}`)}</Text>
                  </Pressable>
                ))}
              </View>
              <Button label={t('tools.peri.ended')} onPress={finish} />
            </>
          ) : (
            <Button label={t('tools.peri.started')} onPress={() => { setNow(Date.now()); setStart(Date.now()); }} />
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('tools.peri.trend')}</Text>
          <View style={styles.chart} accessibilityLabel={weeks.map((w) => `${w.weekStart}: ${w.hot}+${w.sweat}`).join(', ')}>
            {weeks.map((w) => (
              <View key={w.weekStart} style={styles.barCol}>
                <View style={[styles.bar, { height: (w.sweat / max) * 100, backgroundColor: palette.violet500 }]} />
                <View style={[styles.bar, { height: (w.hot / max) * 100, backgroundColor: palette.rose500 }]} />
                <Text style={styles.barLabel}>{new Date(w.weekStart + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'numeric' })}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.legend}>
            <Text style={{ color: palette.rose500 }}>■</Text> {t('tools.peri.hotFlash')}   <Text style={{ color: palette.violet500 }}>■</Text> {t('tools.peri.nightSweat')}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>✨ {t('tools.peri.analysis')}</Text>
          {pro ? (
            analysis.total === 0 ? (
              <Text style={styles.legend}>{t('tools.peri.analysisEmpty')}</Text>
            ) : (
              <>
                <Text style={styles.legend}>{t('tools.peri.avgIntensity', { n: analysis.avgIntensity.toFixed(1) })}</Text>
                {analysis.avgDurationMin != null && <Text style={styles.legend}>{t('tools.peri.avgDuration', { n: analysis.avgDurationMin })}</Text>}
                <Text style={styles.legend}>{t('tools.peri.nightShare', { n: analysis.nightPct })}</Text>
                {analysis.topTriggers.map((x) => (
                  <Text key={x.tag} style={styles.legend}>
                    • {t(`tools.peri.triggers.${x.tag}`)}: {x.count}
                  </Text>
                ))}
              </>
            )
          ) : (
            <Button label={t('tools.peri.analysisLocked')} kind="soft" onPress={() => openPaywall('peri')} />
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('tools.history')}</Text>
          {(events.data ?? []).filter((e) => e.kind !== 'sleep_check').slice(0, 15).map((e) => (
            <View key={e.id} style={styles.histRow}>
              <Text style={styles.histText}>
                {e.kind === 'hot_flash' ? '🔥' : '💦'} {new Date(e.at).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}
              </Text>
              <Text style={styles.histVal}>
                {e.duration_sec ? `${Math.round(e.duration_sec / 60) || '<1'} dk · ` : ''}
                {t(`log.severity.l${e.intensity}`)}
                {splitTags(e.trigger_tag).map((g) => ` · ${t(`tools.peri.triggers.${g}`)}`).join('')}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.note}>⚕️ {t('tools.peri.note')}</Text>
      </ScrollView>
      <HotFlashDetailSheet eventId={detail?.id ?? null} at={detail?.at ?? null} onClose={() => setDetail(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  cool: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#E6F3FB', borderRadius: 18, padding: 14 },
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 10 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  timer: { fontFamily: fonts.extrabold, fontSize: 32, color: palette.rose500, textAlign: 'center' },
  label: { fontFamily: fonts.bold, fontSize: 11.5, color: palette.ink600 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, backgroundColor: palette.sand },
  chipOn: { backgroundColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 130 },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: 14, borderRadius: 4 },
  barLabel: { fontFamily: fonts.medium, fontSize: 9, color: palette.ink500, marginTop: 4 },
  legend: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink600 },
  histRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  histText: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink700 },
  histVal: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.ink800, flexShrink: 1, textAlign: 'right' },
  note: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16, color: palette.ink500 },
});
