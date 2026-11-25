import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useToolList, useToolMutations } from '@/features/tools/api';
import { useIsPro } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { periAnalysis, TRIGGERS, weeklyCounts } from '@/features/tools/peri';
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
  useEffect(() => {
    if (!start) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [start]);

  const pro = useIsPro();
  const analysis = periAnalysis(events.data ?? []);
  const weeks = weeklyCounts(events.data ?? [], 8);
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
          <Text style={styles.cardTitle}>🔥 {t('tools.peri.hotFlash')}</Text>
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
          <Button
            label={`💦 ${t('tools.peri.nightSweat')}`}
            kind="light"
            onPress={() => insert.mutate({ kind: 'night_sweat', at: new Date().toISOString(), intensity: 2 })}
          />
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
          {(events.data ?? []).slice(0, 15).map((e) => (
            <View key={e.id} style={styles.histRow}>
              <Text style={styles.histText}>
                {e.kind === 'hot_flash' ? '🔥' : '💦'} {new Date(e.at).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}
              </Text>
              <Text style={styles.histVal}>
                {e.duration_sec ? `${Math.round(e.duration_sec / 60) || '<1'} dk · ` : ''}
                {t(`log.severity.l${e.intensity}`)}
                {e.trigger_tag ? ` · ${t(`tools.peri.triggers.${e.trigger_tag}`)}` : ''}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.note}>⚕️ {t('tools.peri.note')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
