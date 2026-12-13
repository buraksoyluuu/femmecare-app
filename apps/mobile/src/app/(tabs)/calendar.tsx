import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';

import { OfflineBanner } from '@/components/OfflineBanner';

import { Button } from '@/components/fc/Button';
import { useLogs, usePeriods, useProfile, useSavePeriods } from '@/features/cycle/api';
import {
  CALENDAR_RULES,
  changeCount,
  cycleStats,
  dayType,
  editWarnings,
  effectiveSettings,
  groupDays,
  isSelectable,
  monthGrid,
  periodDaySet,
  periodsToSave,
  predictedDays,
  ongoingPeriodDays,
  predictionFor,
  type EditWarning,
} from '@/features/cycle/calendar';
import { Card, CycleChart, Dialog, Legend, MonthGrid, MonthHeader, StatTile, Weekdays, type Cell } from '@/features/cycle/components';
import { daysOf } from '@/features/cycle/calendar';
import { MENOPAUSE_THRESHOLD_DAYS, modeConfig, periStatus } from '@/features/mode/config';
import { daysBetween, parseISODate, toISODate } from '@/features/onboarding/model';
import { fonts, palette, spacing } from '@/theme/tokens';

type Pending = { warnings: EditWarning[]; spotting: string[] };

export default function CalendarScreen() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);

  const [cursor, setCursor] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const [draft, setDraft] = useState<Set<string> | null>(null); // düzenleme modunda regl günleri
  const [pending, setPending] = useState<Pending | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const profile = useProfile();
  const settingsFromProfile = {
    cycleLength: profile.data?.avg_cycle_length ?? 28,
    periodLength: profile.data?.avg_period_length ?? 5,
    regularity: profile.data?.regularity ?? 'unsure',
  };
  const periods = usePeriods(settingsFromProfile.periodLength);
  const weeks = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor]);
  const from = weeks[0][0].date;
  const to = weeks[weeks.length - 1][6].date;
  const logs = useLogs(from, to);
  const save = useSavePeriods();

  const saved = useMemo(() => periodDaySet(periods.data ?? []), [periods.data]);
  const stats = useMemo(() => cycleStats(periods.data ?? []), [periods.data]);
  const settings = effectiveSettings(stats, settingsFromProfile);
  const prediction = useMemo(() => predictionFor(periods.data ?? [], settingsFromProfile, today), [periods.data, settingsFromProfile.cycleLength, settingsFromProfile.periodLength, settingsFromProfile.regularity]); // eslint-disable-line react-hooks/exhaustive-deps
  // Süren reglin kalan günleri de tahmini regl olarak hemen işlenir.
  const predictedAll = useMemo(() => {
    const p = predictedDays(prediction, settings.periodLength);
    ongoingPeriodDays(periods.data ?? [], todayIso, settings.periodLength).forEach((d) => p.period.add(d));
    return p;
  }, [prediction, settings.periodLength, periods.data, todayIso]);
  const logDays = useMemo(() => new Set((logs.data ?? []).filter((l) => Object.keys(l.entries ?? {}).length || l.note || l.flow).map((l) => l.log_date)), [logs.data]);
  const mode = profile.data?.mode ?? 'cycle';
  // Madde 1: takvim katmanları mod config'inden.
  const layers = modeConfig(mode).calendar;
  const showFertility = layers.fertility;
  const lastStart = (periods.data ?? []).map((p) => p.start).sort().pop() ?? null;
  const sinceLast = lastStart ? daysBetween(parseISODate(lastStart), today) : null;
  const peri = periStatus(sinceLast);
  const editing = draft !== null;
  const predicted = layers.predictedPeriod ? predictedAll : { ...predictedAll, period: new Set<string>(), range: new Set<string>() };

  const fmtDay = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso + 'T12:00:00').toLocaleDateString(locale, opts);

  const cells: Cell[][] = weeks.map((w) =>
    w.map(({ date, inMonth }) => {
      let type = dayType(date, inMonth, { today: todayIso, periodDays: saved, logDays, prediction, predictedPeriodLength: settings.periodLength, showFertility }, predicted);
      if (editing && inMonth) type = !isSelectable(date, today) ? 'editDisabled' : draft!.has(date) ? 'editOn' : 'editOff';
      return { date, day: Number(date.slice(8)), type, hasLog: !editing && logDays.has(date), label: fmtDay(date, { day: 'numeric', month: 'long', weekday: 'long' }) };
    }),
  );

  const shift = (n: number) => setCursor(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));

  const onDay = (c: Cell) => {
    if (!editing) return router.push({ pathname: '/day/[date]', params: { date: c.date } });
    if (!isSelectable(c.date, today)) return flash(t('cal.futureToast')); // T9
    setDraft((d) => {
      const next = new Set(d!);
      if (next.has(c.date)) next.delete(c.date);
      else next.add(c.date);
      return next;
    });
  };

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  const changes = draft ? changeCount(saved, draft) : 0;

  const trySave = () => {
    if (!draft) return;
    const warnings = editWarnings(groupDays(draft));
    if (warnings.length) setPending({ warnings, spotting: [] });
    else commit(draft, []);
  };

  /** Uyarılar sırayla gösterilir; her biri onaylanınca bir sonrakine geçilir. */
  const resolveWarning = (action: 'back' | 'continue' | 'spotting') => {
    if (!pending || !draft) return;
    if (action === 'back') return setPending(null);
    const [head, ...rest] = pending.warnings;
    let spotting = pending.spotting;
    let nextDraft = draft;
    if (action === 'spotting' && head.kind === 'shortCycle') {
      const p = groupDays(draft).find((x) => x.start === head.to)!;
      spotting = [...spotting, ...daysOf(p)];
      nextDraft = new Set([...draft].filter((d) => !spotting.includes(d)));
      setDraft(nextDraft);
    }
    if (rest.length) setPending({ warnings: rest, spotting });
    else {
      setPending(null);
      commit(nextDraft, spotting);
    }
  };

  function commit(after: Set<string>, spotting: string[]) {
    const diff = [...after].filter((d) => !saved.has(d)).concat([...saved].filter((d) => !after.has(d)), spotting).sort();
    if (!diff.length) return setDraft(null);
    const payload = periodsToSave(after, diff[0], diff[diff.length - 1]);
    save.mutate(
      { ...payload, spottingDays: spotting },
      {
        onSuccess: () => {
          setDraft(null);
          flash(layers.predictedPeriod ? t('cal.saved') : t('cal.savedPlain')); // T13
        },
        onError: () => flash(t('cal.saveError')),
      },
    );
  }

  const cancel = () => (changes > 0 ? setConfirmLeave(true) : setDraft(null)); // T12

  const monthTitle = new Date(cursor.y, cursor.m, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const head = pending?.warnings[0];
  // Perimenopozda regl aralıkları uzun olabilir: 60 gün üst sınırı uygulanmaz, yalnızca hatalı kısa aralıklar atılır.
  const periIntervals = [...stats.cycleLengths, ...stats.suspect.filter((c) => c.days > CALENDAR_RULES.validCycle.max)].sort((a, b) => a.start.localeCompare(b.start));
  const chartSrc = layers.sinceLastSummary ? periIntervals : stats.cycleLengths;
  const chartData = chartSrc.slice(-CALENDAR_RULES.chartCycles).map((c) => ({ label: fmtDay(c.start, { month: 'short' }), days: c.days }));
  const shortSuspects = stats.suspect.filter((c) => c.days < CALENDAR_RULES.validCycle.min);

  if (profile.isLoading || periods.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.violet600} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AppHeader />
      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.body}>
        {editing ? (
          <View style={styles.banner}>
            <Text style={styles.bannerEmoji}>✏️</Text>
            <View style={styles.flex}>
              <Text style={styles.bannerTitle}>{t('cal.editBanner.title')}</Text>
              <Text style={styles.bannerBody}>{t('cal.editBanner.body')}</Text>
            </View>
          </View>
        ) : (
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">
              {t('cal.title')}
            </Text>
            {layers.editPeriods ? (
              <Pressable accessibilityRole="button" testID="edit-period" onPress={() => setDraft(new Set(saved))} style={styles.editBtn}>
                <Feather name="edit-2" size={12} color={palette.rose700} />
                <Text style={styles.editText}>{t('cal.edit')}</Text>
              </Pressable>
            ) : null}
          </View>
        )}

        <Card>
          <MonthHeader
            title={monthTitle}
            subtitle={editing ? t('cal.editing') : layers.sinceLastSummary ? (sinceLast == null ? t('log.noLastPeriod') : t('log.sinceLast', { n: sinceLast })) : stats.cycleLengths.length < 2 ? t('cal.avgCycleSubInput', { n: settings.cycleLength }) : stats.cycleLengths.length < 3 ? t('cal.avgCycleSubFew', { n: settings.cycleLength, c: stats.cycleLengths.length }) : t('cal.avgCycleSub', { n: settings.cycleLength })}
            onPrev={() => shift(-1)}
            onNext={() => shift(1)}
          />
          <Weekdays />
          <MonthGrid weeks={cells} onPress={onDay} />
          <Legend edit={editing} predicted={layers.predictedPeriod} fertility={layers.fertility} />
        </Card>

        {!editing && (
          <>
            {layers.sinceLastSummary ? (
              <>
                <View style={styles.stats}>
                  <StatTile value={sinceLast == null ? '—' : t('cal.summary.days', { n: sinceLast })} label={t('cal.peri.sinceLast')} />
                  <StatTile value={String((periods.data ?? []).filter((p) => daysBetween(parseISODate(p.start), today) <= 365).length)} label={t('cal.peri.periods12m')} />
                </View>
                <Card>
                  <Text style={styles.cardTitle}>{t(`cal.peri.${peri.kind}.title`, { n: 'days' in peri ? peri.days : 0 })}</Text>
                  <Text style={styles.muted}>{t(`cal.peri.${peri.kind}.body`, { n: 'days' in peri ? peri.days : 0, left: 'days' in peri ? Math.max(0, MENOPAUSE_THRESHOLD_DAYS - peri.days) : 0 })}</Text>
                </Card>
              </>
            ) : (
            <View style={styles.stats}>
              <StatTile value={t('cal.summary.days', { n: settings.cycleLength })} label={stats.cycleLengths.length < 2 ? t('cal.summary.yourInput') : stats.cycleLengths.length < 3 ? t('cal.summary.basedOn', { c: stats.cycleLengths.length }) : t('cal.summary.avgCycle')} />
              <StatTile value={t('cal.summary.days', { n: settings.periodLength })} label={t('cal.summary.avgPeriod')} />
              <StatTile
                value={prediction.kind === 'none' ? t('cal.summary.none') : prediction.kind === 'range' ? `${fmtDay(toISODate(prediction.nextPeriodFrom), { day: 'numeric' })}–${fmtDay(toISODate(prediction.nextPeriodTo), { day: 'numeric', month: 'short' })}` : fmtDay(toISODate(prediction.nextPeriod), { day: 'numeric', month: 'long' })}
                label={t('cal.summary.nextPeriod')}
              />
            </View>
            )}
            {shortSuspects.length > 0 && (
              <Pressable accessibilityRole="button" testID="suspect-cycle" onPress={() => setDraft(new Set(saved))} style={styles.suspect}>
                <Text style={styles.suspectTitle}>{t('cal.suspect.title', { count: shortSuspects.length })}</Text>
                <Text style={styles.muted}>{t('cal.suspect.body', { date: fmtDay(shortSuspects[shortSuspects.length - 1].start, { day: 'numeric', month: 'long' }), n: shortSuspects[shortSuspects.length - 1].days })}</Text>
                <Text style={styles.editText}>{t('cal.suspect.cta')} →</Text>
              </Pressable>
            )}
            <Card>
              <Text style={styles.cardTitle}>{layers.sinceLastSummary ? t('cal.chart.periTitle') : t('cal.chart.title', { n: CALENDAR_RULES.chartCycles })}</Text>
              {chartData.length ? <CycleChart data={chartData} band={!layers.sinceLastSummary} /> : <Text style={styles.muted}>{t('cal.chart.empty')}</Text>}
            </Card>
          </>
        )}
      </ScrollView>

      {editing && (
        <View style={styles.footer}>
          <View style={styles.cancel}>
            <Button label={t('cal.cancel')} kind="light" onPress={cancel} />
          </View>
          <View style={styles.flex2}>
            <Button
              label={changes ? t('cal.save', { count: changes }) : t('cal.saveNone')}
              onPress={trySave}
              disabled={!changes}
              loading={save.isPending}
            />
          </View>
        </View>
      )}

      {toast && (
        <View style={styles.toast} accessibilityLiveRegion="polite">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      <Dialog
        visible={head?.kind === 'longPeriod'}
        icon="⚠️"
        iconBg="#FFF1C7"
        title={head?.kind === 'longPeriod' ? t('cal.long.title', { n: head.days }) : ''}
        body={t('cal.long.body')}
        actions={[
          { label: t('cal.long.back'), kind: 'primary', onPress: () => resolveWarning('back') },
          { label: t('cal.long.saveAnyway'), kind: 'ghost', onPress: () => resolveWarning('continue') },
        ]}
      />
      <Dialog
        visible={head?.kind === 'shortCycle'}
        icon="📏"
        iconBg={palette.violet50}
        title={t('cal.short.title')}
        body={
          head?.kind === 'shortCycle'
            ? t('cal.short.body', { n: head.days, from: fmtDay(head.from, { day: 'numeric', month: 'long' }), to: fmtDay(head.to, { day: 'numeric', month: 'long' }) })
            : ''
        }
        actions={[
          { label: t('cal.short.asSpotting'), kind: 'primary', onPress: () => resolveWarning('spotting') },
          { label: t('cal.short.asPeriod'), kind: 'light', onPress: () => resolveWarning('continue') },
          { label: t('cal.short.back'), kind: 'ghost', onPress: () => resolveWarning('back') },
        ]}
      />
      <Dialog
        visible={confirmLeave}
        icon="📝"
        iconBg={palette.rose100}
        title={t('cal.unsaved.title')}
        body={t('cal.unsaved.body')}
        actions={[
          { label: t('cal.unsaved.keep'), kind: 'primary', onPress: () => setConfirmLeave(false) },
          {
            label: t('cal.unsaved.discard'),
            kind: 'danger',
            onPress: () => {
              setConfirmLeave(false);
              setDraft(null);
            },
          },
        ]}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  flex: { flex: 1 },
  flex2: { flex: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: palette.rose100, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16 },
  editText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.rose700 },
  banner: { flexDirection: 'row', gap: 10, backgroundColor: palette.rose100, borderRadius: 16, padding: 14 },
  bannerEmoji: { fontSize: 16 },
  bannerTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.rose700 },
  bannerBody: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  suspect: { backgroundColor: '#FFF4E5', borderRadius: 16, padding: spacing.md, gap: 4, borderWidth: 1, borderColor: '#F5C98A' },
  suspectTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: '#8A4B00' },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  muted: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500 },
  footer: { flexDirection: 'row', gap: 10, padding: 15, backgroundColor: palette.white, borderTopWidth: 1, borderTopColor: '#ECEEF3' },
  cancel: { flex: 1 },
  toast: { position: 'absolute', left: 20, right: 20, bottom: 90, backgroundColor: palette.ink800, borderRadius: 14, padding: 12 },
  toastText: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.white, textAlign: 'center' },
});
