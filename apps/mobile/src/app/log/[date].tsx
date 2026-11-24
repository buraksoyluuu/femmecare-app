import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { useLog, usePeriods, useProfile, useSaveLog } from '@/features/cycle/api';
import { cycleDayInfo, cycleStats, effectiveSettings } from '@/features/cycle/calendar';
import { ALL_ITEMS, categoriesFor, cycleSeverity, entryCount, FLOW_ITEMS, needsWarning, toggleEntry } from '@/features/log/catalog';
import { favoriteItemIds } from '@/features/log/favorites';
import { SymptomTile } from '@/features/log/SymptomTile';
import { toISODate, type Mode } from '@/features/onboarding/model';
import { fonts, palette, radius, spacing } from '@/theme/tokens';
import type { DailyLog, FlowLevel } from '@/types/database';

/** Günlük kayıt 2.0 (K1–K5) + uyarı belirtisi (K3). */
export default function LogScreen() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const existing = useLog(date);
  const profile = useProfile();
  if (existing.isLoading || profile.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.violet600} />
      </View>
    );
  }
  return <LogForm date={date} initial={existing.data ?? null} />;
}

function LogForm({ date, initial }: { date: string; initial: DailyLog | null }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const todayIso = toISODate(new Date());

  const profile = useProfile();
  const base = { cycleLength: profile.data?.avg_cycle_length ?? 28, periodLength: profile.data?.avg_period_length ?? 5, regularity: profile.data?.regularity ?? 'unsure' };
  const periods = usePeriods(base.periodLength);
  const save = useSaveLog();
  const mode = (profile.data?.mode ?? 'cycle') as Mode;

  const [flow, setFlow] = useState<FlowLevel | null>(initial?.flow ?? null);
  const [entries, setEntries] = useState<Record<string, number>>(initial?.entries ?? {});
  const [note, setNote] = useState(initial?.note ?? '');
  const [bbt, setBbt] = useState(initial?.bbt != null ? String(initial.bbt) : '');
  const [weight, setWeight] = useState(initial?.weight != null ? String(initial.weight) : '');
  const [water, setWater] = useState(initial?.water ?? 0);
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);

  const info = cycleDayInfo(date, periods.data ?? [], effectiveSettings(cycleStats(periods.data ?? []), base).cycleLength);
  const categories = categoriesFor(mode);
  const favorites = favoriteItemIds(profile.data?.favorite_symptoms ?? []);
  const num = (s: string) => (s.trim() ? Number(s.replace(',', '.')) : null);
  const count = entryCount({ flow, entries, note, bbt: num(bbt), weight: num(weight), water });

  const q = query.trim().toLocaleLowerCase(locale);
  const matches = (id: string) => !q || t(`log.item.${id}`).toLocaleLowerCase(locale).includes(q);

  const tap = (id: string) => {
    const adding = !entries[id];
    setEntries((e) => toggleEntry(e, id));
    if (adding && needsWarning(null, id)) setWarn(id);
  };
  const longPress = (id: string) => setEntries((e) => cycleSeverity(e, id));
  const pickFlow = (f: FlowLevel) => {
    const next = flow === f ? null : f;
    setFlow(next);
    if (next && needsWarning(next)) setWarn(next);
  };

  const submit = () =>
    save.mutate(
      { date, flow, entries, note: note || null, bbt: num(bbt), weight: num(weight), water: water || null },
      { onSuccess: () => router.back() },
    );

  const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', weekday: 'long' });
  const sub = [dateLabel, info ? t(`day.phase.${info.phase}`) : null, info ? t('day.cycleDay', { n: info.cycleDay }) : null].filter(Boolean).join(' · ');
  const tiles = (ids: string[]) =>
    ids.filter(matches).map((id) => (
      <SymptomTile
        key={id}
        emoji={ALL_ITEMS[id]?.emoji ?? '•'}
        label={t(`log.item.${id}`)}
        severity={entries[id] ?? 0}
        warning={ALL_ITEMS[id]?.warning}
        onPress={() => tap(id)}
        onLongPress={() => longPress(id)}
      />
    ));

  const showFlow = mode === 'cycle' || mode === 'ttc' || mode === 'perimenopause';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('day.close')} hitSlop={12} onPress={() => router.back()}>
          <Feather name="x" size={20} color={palette.ink600} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title} accessibilityRole="header">
            {date === todayIso ? t('log.title') : t('log.titleDate')}
          </Text>
          <Text style={styles.sub}>{sub}</Text>
        </View>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {favorites.length > 0 && !q && (
          <Section title={`⭐ ${t('log.favorites')}`}>
            <View style={styles.tiles}>{tiles(favorites)}</View>
          </Section>
        )}

        <View style={styles.search}>
          <Feather name="search" size={14} color={palette.ink500} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t('log.search')}
            placeholderTextColor={palette.ink500}
            style={styles.searchInput}
            accessibilityLabel={t('log.search')}
          />
        </View>

        {showFlow && !q && (
          <Section title={`🩸 ${t('log.flow')}`} right={flow ? t('log.selected', { n: 1 }) : undefined}>
            <View style={styles.tiles}>
              {FLOW_ITEMS.map((f) => (
                <SymptomTile key={f.id} emoji={f.emoji} label={t(`log.flowLevel.${f.id}`)} severity={flow === f.id ? 1 : 0} warning={f.warning} onPress={() => pickFlow(f.id)} />
              ))}
              {tiles(['clots'])}
            </View>
          </Section>
        )}

        {categories
          .filter((c) => c.id !== 'flowExtra')
          .map((c) => {
            const ids = c.items.map((i) => i.id);
            const n = ids.filter((id) => entries[id]).length;
            if (c.hidden) {
              return (
                <Section key={c.id} title={`${c.emoji} ${t(`log.cat.${c.id}`)}`} right={showHidden ? t('log.hide') : t('log.show')} onRight={() => setShowHidden((s) => !s)}>
                  {showHidden ? <View style={styles.tiles}>{tiles(ids)}</View> : <Text style={styles.muted}>{t('log.hiddenInfo')}</Text>}
                </Section>
              );
            }
            const shown = tiles(ids);
            if (!shown.length) return null;
            return (
              <Section key={c.id} title={`${c.emoji} ${t(`log.cat.${c.id}`)}`} right={n ? t('log.selected', { n }) : undefined}>
                <View style={styles.tiles}>{shown}</View>
              </Section>
            );
          })}

        {!q && (
          <Section title={`📏 ${t('log.measure')}`}>
            <View style={styles.measures}>
              <TextInput value={bbt} onChangeText={setBbt} keyboardType="decimal-pad" placeholder={`🌡️ ${t('log.bbt')}`} placeholderTextColor={palette.ink500} style={styles.measure} accessibilityLabel={t('log.bbt')} />
              <TextInput value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder={`⚖️ ${t('log.weight')}`} placeholderTextColor={palette.ink500} style={styles.measure} accessibilityLabel={t('log.weight')} />
              <Pressable accessibilityRole="button" onPress={() => setWater((w) => (w >= 8 ? 0 : w + 1))} style={styles.measure}>
                <Text style={styles.measureText}>💧 {t('log.water', { n: water })}</Text>
              </Pressable>
            </View>
          </Section>
        )}

        {!q && (
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder={t('log.note')}
            placeholderTextColor={palette.ink500}
            style={styles.note}
            multiline
            maxLength={1000}
            accessibilityLabel={t('log.note')}
          />
        )}
        <Text style={styles.hint}>{t('log.longPressHint')}</Text>
        {save.isError && <Text style={styles.error}>{t('log.error')}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        <Button label={count ? t('log.save', { count }) : t('log.saveEmpty')} onPress={submit} loading={save.isPending} />
      </View>

      <WarningSheet id={warn} onClose={() => setWarn(null)} />
    </SafeAreaView>
  );
}

function Section({ title, right, onRight, children }: { title: string; right?: string; onRight?: () => void; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right ? (
          <Text style={styles.sectionRight} onPress={onRight} accessibilityRole={onRight ? 'button' : 'text'}>
            {right}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** K3 uyarı belirtisi. ⚕️ Metinler jinekolog onayına tabi; 112 Türkiye acil numarası. */
function WarningSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  if (!id) return null;
  const items = t(`log.warn.items.${id}`, { returnObjects: true, defaultValue: [] }) as string[];
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.scrim}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle} accessibilityRole="header">
            ⚠️ {t(`log.warn.title.${id}`)}
          </Text>
          <Text style={styles.sheetIntro}>{t('log.warn.intro')}</Text>
          {items.map((s) => (
            <Text key={s} style={styles.bullet}>
              • {s}
            </Text>
          ))}
          <View style={styles.emergency}>
            <Text style={styles.emergencyText}>🚨 {t('log.warn.emergency')}</Text>
          </View>
          <Button label={t('log.warn.call')} kind="light" onPress={() => Linking.openURL('tel:112')} />
          <Button label={t('log.warn.ok')} kind="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: palette.white },
  headerText: { flex: 1, alignItems: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 10, color: palette.ink500 },
  body: { padding: 15, gap: 12, paddingBottom: 30 },
  section: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 12 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.ink800 },
  sectionRight: { fontFamily: fonts.bold, fontSize: 10.5, color: palette.rose500 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, justifyContent: 'flex-start' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.white, borderRadius: 14, paddingHorizontal: 12 },
  searchInput: { flex: 1, height: 42, fontFamily: fonts.medium, fontSize: 12, color: palette.ink800 },
  muted: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
  measures: { flexDirection: 'row', gap: spacing.sm },
  measure: { flex: 1, height: 40, borderRadius: 20, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 10, justifyContent: 'center', fontFamily: fonts.semibold, fontSize: 11, color: palette.ink800 },
  measureText: { fontFamily: fonts.semibold, fontSize: 11, color: palette.ink800 },
  note: { backgroundColor: palette.white, borderRadius: radius.md, padding: 12, minHeight: 56, fontFamily: fonts.medium, fontSize: 12, color: palette.ink800 },
  hint: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500, textAlign: 'center' },
  error: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.red600, textAlign: 'center' },
  footer: { padding: 15, backgroundColor: palette.white },
  scrim: { flex: 1, backgroundColor: 'rgba(27,31,50,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 10, paddingBottom: 34 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: palette.line },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  sheetIntro: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink600 },
  bullet: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink800 },
  emergency: { backgroundColor: palette.rose100, borderRadius: 12, padding: 12 },
  emergencyText: { fontFamily: fonts.bold, fontSize: 11.5, color: palette.red600 },
});
