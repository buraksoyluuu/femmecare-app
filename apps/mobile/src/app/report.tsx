import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import { daysBetween, parseISODate } from '@/features/onboarding/model';
import { useToolList } from '@/features/tools/api';
import { periReportSummary } from '@/features/tools/peri';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, Share, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useLogs, usePeriods, useProfile } from '@/features/cycle/api';
import { addDays, toISODate } from '@/features/onboarding/model';
import { useIsPro } from '@/features/platform/api';
import { openPaywall } from '@/features/pro/paywall';
import { buildReport, FREE_CYCLES, PRO_CYCLES } from '@/features/report/model';
import { pdfFileName } from '@/features/report/fileName';
import { reportHtml } from '@/features/report/pdf';
import { fonts, palette } from '@/theme/tokens';

function pdfFile(uri: string, lang: string): string {
  try {
    const dest = new File(Paths.cache, pdfFileName(lang));
    if (dest.exists) dest.delete();
    new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}

/** D1–D7 Döngü Karnem. Ücretsiz: son 3 döngü. PRO: 12 döngü + doktor PDF'i. ⚕️ Tanı koymaz. */
export default function ReportScreen() {
  const { t, i18n } = useTranslation();
  const pro = useIsPro();
  const profile = useProfile();
  const periods = usePeriods(profile.data?.avg_period_length ?? 5);
  const today = new Date();
  const logs = useLogs(toISODate(addDays(today, -400)), toISODate(today));
  const [busy, setBusy] = useState(false);
  const periEvents = useToolList('peri_events', { limit: 1000 });
  const meds = useToolList('medications');
  const [shareOpen, setShareOpen] = useState(false);
  const [range, setRange] = useState<3 | 6 | 12>(3);
  const [withSymptoms, setWithSymptoms] = useState(true);
  const report = useMemo(() => buildReport(periods.data ?? [], logs.data ?? [], pro ? PRO_CYCLES : FREE_CYCLES), [periods.data, logs.data, pro]);
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const date = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });

  const exportPdf = async () => {
    if (!pro) return openPaywall('report');
    setBusy(true);
    try {
      // D7: dönem + eklenecekler seçimi.
      const base = buildReport(periods.data ?? [], logs.data ?? [], range);
      const r = withSymptoms ? base : { ...base, topSymptoms: [], cycles: base.cycles.map((c) => ({ ...c, topSymptoms: [] })) };
      setShareOpen(false);
      const isPeri = profile.data?.mode === 'perimenopause';
      const lastStart = [...(periods.data ?? [])].map((p) => p.start).sort().pop();
      const peri = isPeri
        ? {
            ...periReportSummary(periEvents.data ?? []),
            meds: (meds.data ?? []).filter((m) => m.active).map((m) => ({ kind: m.kind, name: m.name, dose: m.dose, time_of_day: m.time_of_day })),
            lastPeriodDays: lastStart ? daysBetween(parseISODate(lastStart), new Date()) : null,
          }
        : null;
      const { uri } = await Print.printToFileAsync({ html: reportHtml(r, { t, locale, name: profile.data?.display_name ?? null, birthYear: profile.data?.birth_year ?? null, peri }) });
      const file = pdfFile(uri, i18n.language);
      await Sharing.shareAsync(file, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t('report.pdf') });
    } finally {
      setBusy(false);
    }
  };

  const enough = report.cycles.length > 0;

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t(profile.data?.mode === 'perimenopause' ? 'report.titlePeri' : 'report.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        {!enough ? (
          <Text style={styles.empty}>{t('report.empty')}</Text>
        ) : (
          <>
            <View style={styles.grid}>
              <Tile label={t('report.avgCycle')} value={report.avgCycle ? t('report.days', { n: report.avgCycle }) : '—'} />
              <Tile label={t('report.avgPeriod')} value={report.avgPeriod ? t('report.days', { n: report.avgPeriod }) : '—'} />
              <Tile label={t('report.range')} value={report.minCycle ? `${report.minCycle}–${report.maxCycle}` : '—'} />
              <Tile label={t('report.regularity')} value={t(`report.reg.${report.regularity}`)} />
            </View>

            {report.flags.length > 0 && (
              <View style={styles.flags}>
                <Text style={styles.flagsTitle}>⚕️ {t('report.flagsTitle')}</Text>
                {report.flags.map((f) => (
                  <Text key={f} style={styles.flag}>
                    • {t(`report.flags.${f}`)}
                  </Text>
                ))}
                <Text style={styles.flagNote}>{t('report.flagsNote')}</Text>
              </View>
            )}

            <Text style={styles.h}>{t('report.cycles', { n: report.cycles.length })}</Text>
            {report.cycles.map((c) => (
              <View key={c.start} style={[styles.cycle, c.suspect && { opacity: 0.55 }]}>
                <View style={styles.cycleHead}>
                  <Text style={styles.cycleDate}>{date(c.start)}</Text>
                  <Text style={[styles.cycleLen, c.suspect && { color: '#8A4B00' }]}>{c.suspect ? t('report.suspect', { n: c.cycleDays }) : c.cycleDays ? t('report.days', { n: c.cycleDays }) : t('report.ongoing')}</Text>
                </View>
                {c.cycleDays ? (
                  <View style={styles.barTrack}>
                    <View style={[styles.barPeriod, { flex: c.periodDays }]} />
                    <View style={{ flex: Math.max(1, c.cycleDays - c.periodDays) }} />
                  </View>
                ) : (
                  // Madde 5: devam eden döngü — gerçek gün / ortalama oranı.
                  <OngoingBar start={c.start} periodDays={c.periodDays} avg={report.avgCycle ?? 28} />
                )}
                <Text style={styles.cycleMeta}>
                  {t('report.periodDays', { n: c.periodDays })}
                  {c.painDays ? ` · ${t('report.painDays', { n: c.painDays })}` : ''}
                  {c.topSymptoms.length ? ` · ${c.topSymptoms.map((s) => t(`log.item.${s.id}`)).join(', ')}` : ''}
                </Text>
              </View>
            ))}
            {!pro && (
              <Text style={styles.more} onPress={() => openPaywall('report')}>
                ✨ {t('report.morePro', { n: PRO_CYCLES })}
              </Text>
            )}

            {report.topSymptoms.length > 0 && (
              <>
                <Text style={styles.h}>{t('report.topSymptoms')}</Text>
                <View style={styles.card}>
                  {report.topSymptoms.map((s) => (
                    <View key={s.id} style={styles.symRow}>
                      <Text style={styles.symName}>{t(`log.item.${s.id}`)}</Text>
                      <Text style={styles.symVal}>{t('report.days', { n: s.days })}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}
            <Button label={pro ? t('report.pdf') : `✨ ${t('report.pdf')}`} kind={pro ? 'primary' : 'soft'} onPress={() => (pro ? setShareOpen(true) : openPaywall('report'))} loading={busy} />
            <Button kind="light" label={`💞 ${t('report.share.partner')}`} onPress={() => void Share.share({ message: summaryText(report, t) })} />
            <Text style={styles.disclaimer}>⚕️ {t('report.disclaimer')}</Text>
          </>
        )}
      </ScrollView>
      {/* D7 raporu paylaş */}
      <Modal visible={shareOpen} transparent animationType="slide" onRequestClose={() => setShareOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setShareOpen(false)} />
        <View style={styles.sheet}>
          <Text style={styles.h}>{t('report.share.title')}</Text>
          <Text style={styles.sheetLabel}>{t('report.share.period')}</Text>
          <View style={styles.sheetRow}>
            {([3, 6, 12] as const).map((n) => (
              <Pressable key={n} accessibilityRole="radio" accessibilityState={{ selected: range === n }} aria-selected={range === n} onPress={() => setRange(n)} style={[styles.sheetChip, range === n && styles.sheetChipOn]}>
                <Text style={[styles.sheetChipText, range === n && styles.sheetChipTextOn]}>{t('report.share.last', { n })}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.sheetLabel}>{t('report.share.include')}</Text>
          <View style={styles.sheetToggle}>
            <Text style={styles.symName}>{t('report.share.cycles')}</Text>
            <Switch value disabled />
          </View>
          <View style={styles.sheetToggle}>
            <Text style={styles.symName}>{t('report.share.symptoms')}</Text>
            <Switch value={withSymptoms} onValueChange={setWithSymptoms} trackColor={{ true: palette.rose500 }} />
          </View>
          <Button label={t('report.share.create')} onPress={exportPdf} loading={busy} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileVal}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

function summaryText(r: ReturnType<typeof buildReport>, t: TFunction) {
  return [
    t('report.share.partnerText'),
    r.avgCycle != null ? `• ${t('report.avgCycle')}: ${t('report.days', { n: r.avgCycle })}` : null,
    r.avgPeriod != null ? `• ${t('report.avgPeriod')}: ${t('report.days', { n: r.avgPeriod })}` : null,
    r.regular != null ? `• ${t('report.regularity')}: ${t(r.regular ? 'report.regular' : 'report.irregular')}` : null,
  ].filter(Boolean).join('\n');
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 10, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34 },
  sheetLabel: { fontFamily: fonts.bold, fontSize: 12.5, letterSpacing: 0.6, color: palette.ink500, textTransform: 'uppercase', marginTop: 4 },
  sheetRow: { flexDirection: 'row', gap: 8 },
  sheetChip: { flex: 1, paddingVertical: 9, borderRadius: 12, backgroundColor: palette.ink100, alignItems: 'center' },
  sheetChipOn: { backgroundColor: palette.rose500 },
  sheetChipText: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink700 },
  sheetChipTextOn: { color: palette.white },
  sheetToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  empty: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500, textAlign: 'center', marginTop: 40, paddingHorizontal: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', flexGrow: 1, backgroundColor: palette.white, borderRadius: 16, padding: 14 },
  tileVal: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800 },
  tileLabel: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  flags: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14, gap: 4 },
  flagsTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.violet600 },
  flag: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink700 },
  flagNote: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, marginTop: 4 },
  h: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800, marginTop: 6 },
  cycle: { backgroundColor: palette.white, borderRadius: 14, padding: 12, gap: 6 },
  cycleHead: { flexDirection: 'row', justifyContent: 'space-between' },
  cycleDate: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  cycleLen: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.rose700 },
  barTrack: { flexDirection: 'row', height: 8, borderRadius: 4, backgroundColor: palette.sand, overflow: 'hidden' },
  barPeriod: { backgroundColor: palette.red500 },
  cycleMeta: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  more: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600, textAlign: 'center' },
  card: { backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 8 },
  symRow: { flexDirection: 'row', justifyContent: 'space-between' },
  symName: { fontFamily: fonts.semibold, fontSize: 14, color: palette.ink700 },
  symVal: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
});

function OngoingBar({ start, periodDays, avg }: { start: string; periodDays: number; avg: number }) {
  const elapsed = Math.max(1, daysBetween(parseISODate(start), new Date()) + 1);
  const total = Math.max(avg, elapsed);
  const p = Math.min(periodDays, elapsed);
  return (
    <View style={styles.barTrack} accessibilityLabel={`${elapsed}/${total}`}>
      <View style={[styles.barPeriod, { flex: p }]} />
      {elapsed > p && <View style={{ flex: elapsed - p, backgroundColor: palette.violet100 }} />}
      <View style={{ flex: Math.max(0.001, total - elapsed) }} />
    </View>
  );
}
