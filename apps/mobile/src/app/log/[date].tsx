import { features } from '@/config/features';
import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { track } from '@/features/analytics';

import { Button } from '@/components/fc/Button';
import { useLog, usePeriods, useProfile, useSaveLog, useSavePeriods } from '@/features/cycle/api';
import { modeConfig } from '@/features/mode/config';
import { cycleDayInfo, cycleStats, effectiveSettings } from '@/features/cycle/calendar';
import { withMeasures } from '@/features/log/measures';
import { ALL_ITEMS, categoriesFor, entryCount, FLOW_ITEMS, MAX_SEVERITY, needsWarning, setSeverity, toggleEntry } from '@/features/log/catalog';
import { favoriteItemIds } from '@/features/log/favorites';
import { SymptomTile } from '@/features/log/SymptomTile';
import { MAX_FAVORITES, useUpdateProfile } from '@/features/profile/api';
import { useCheckBadges } from '@/features/rewards/api';
import { shouldCelebrate } from '@/features/rewards/goals';
import { useCelebrate } from '@/features/rewards/celebrate';
import { useInterstitial } from '@/features/ads/useInterstitial';
import { daysBetween, parseISODate, toISODate, type Mode } from '@/features/onboarding/model';
import { pregnancyInfo } from '@/features/tools/pregnancy';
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
  const badges = useCheckBadges();
  const showCelebrate = useCelebrate((st) => st.show);
  const mode = (profile.data?.mode ?? 'cycle') as Mode;

  const [flow, setFlow] = useState<FlowLevel | null>(initial?.flow ?? null);
  const [entries, setEntries] = useState<Record<string, number>>(initial?.entries ?? {});
  const [note, setNote] = useState(initial?.note ?? '');
  const [bbt, setBbt] = useState(initial?.bbt != null ? String(initial.bbt) : '');
  const [weight, setWeight] = useState(initial?.weight != null ? String(initial.weight) : '');
  const [water, setWater] = useState(initial?.water ?? 0);
  // Madde 8: ölçümler entries içinde 'm.' önekiyle (partnerle paylaşılmaz).
  const [bpSys, setBpSys] = useState(initial?.entries?.['m.bpSys'] != null ? String(initial.entries['m.bpSys']) : '');
  const [bpDia, setBpDia] = useState(initial?.entries?.['m.bpDia'] != null ? String(initial.entries['m.bpDia']) : '');
  const [sleepH, setSleepH] = useState(initial?.entries?.['m.sleepH'] != null ? String(initial.entries['m.sleepH']) : '');
  const [query, setQuery] = useState('');
  const [showHidden, setShowHidden] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);
  const interstitial = useInterstitial();
  // Kanama uyarısı görüldüyse bu kayıttan sonra reklam yok.
  const [sawWarning, setSawWarning] = useState(false);
  const [sevFor, setSevFor] = useState<string | null>(null);
  const [editFavs, setEditFavs] = useState(false);

  const info = cycleDayInfo(date, periods.data ?? [], effectiveSettings(cycleStats(periods.data ?? []), base).cycleLength);
  const categories = categoriesFor(mode);
  const favorites = favoriteItemIds(profile.data?.favorite_symptoms ?? []);
  const num = (s: string) => (s.trim() ? Number(s.replace(',', '.')) : null);
  const count = entryCount({ flow, entries, note, bbt: num(bbt), weight: num(weight), water });

  const q = query.trim().toLocaleLowerCase(locale);
  // Perimenopozda yumurtlama testi anlamsız (kayıtlıysa düzenlenebilsin diye yine gösterilir).
  const hiddenForMode = (id: string) => mode === 'perimenopause' && id === 'test.ovulation' && !entries[id];
  const matches = (id: string) => !hiddenForMode(id) && (!q || t(`log.item.${id}`).toLocaleLowerCase(locale).includes(q));

  const tap = (id: string) => {
    const adding = !entries[id];
    setEntries((e) => toggleEntry(e, id));
    if (adding && needsWarning(null, id)) setWarn(id);
  };
  const longPress = (id: string) => setSevFor(id);
  const pickSeverity = (id: string, level: number) => {
    const adding = !entries[id] && level > 0;
    setEntries((e) => setSeverity(e, id, level));
    setSevFor(null);
    if (adding && needsWarning(null, id)) setWarn(id);
  };
  const pickFlow = (f: FlowLevel) => {
    const next = flow === f ? null : f;
    setFlow(next);
    if (next && needsWarning(next)) setWarn(next);
  };

  // LW2/M4: seri ilerlemesi ya da yeni aksesuar kutlaması; kapatınca geri döner.
  const afterSave = () => {
    track('log_saved');
    badges.mutate(undefined, {
      onSuccess: (b) => {
        if (shouldCelebrate(b.streak, b.new)) {
          // Kutlama kayıt ekranı kapandıktan sonra sekmelerde açılır (üst üste binme yok).
          showCelebrate({ streak: b.streak, badges: b.new });
          router.back();
          return;
        }
        // B-41: ara günlerde sessizce dön; yorucu tekrar yok.
        router.back();
        if (!sawWarning) interstitial('log_saved');
      },
      onError: () => router.back(),
    });
  };
  const [askPeriod, setAskPeriod] = useState(false);
  const savePeriods = useSavePeriods();
  const answerPeriod = (yes: boolean) => {
    setAskPeriod(false);
    if (yes) savePeriods.mutate({ from: date, to: date, periods: [{ start: date, end: date }] }, { onSettled: afterSave });
    else afterSave();
  };

  const submit = () =>
    save.mutate(
      { date, flow, entries: withMeasures(entries, { bpSys: num(bpSys), bpDia: num(bpDia), sleepH: num(sleepH) }), note: note || null, bbt: num(bbt), weight: num(weight), water: water || null },
      {
        onSuccess: (r) => {
          if (r.queued) return router.back();
          // Regl dışı bir günde kanama girildiyse regl başlangıcı mı diye sor (takvim/tahmin bununla güncellenir).
          const bleeding = flow === 'light' || flow === 'medium' || flow === 'heavy' || flow === 'very_heavy';
          const inPeriod = (periods.data ?? []).some((p) => date >= p.start && date <= p.end);
          if (bleeding && !inPeriod && mode !== 'pregnancy') return setAskPeriod(true);
          afterSave();
        },
      },
    );

  const dateLabel = new Date(date + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', weekday: 'long' });
  const preg = mode === 'pregnancy' && profile.data?.pregnancy_lmp ? pregnancyInfo(profile.data.pregnancy_lmp, new Date(date + 'T12:00:00')) : null;
  // Madde 1: başlık mod config'inden — perimenopozda faz/döngü günü yerine "son regl: X gün önce".
  const titleKind = modeConfig(mode).logTitle;
  const lastStart = (periods.data ?? []).map((p) => p.start).filter((x) => x <= date).sort().pop();
  const sinceLast = lastStart ? daysBetween(parseISODate(lastStart), parseISODate(date)) : null;
  const sub =
    titleKind === 'pregnancyWeek' && preg
      ? [dateLabel, t('log.pregWeek', { w: preg.week }), t('tools.week.trimester', { n: preg.trimester })].join(' · ')
      : titleKind === 'sinceLastPeriod'
        ? [dateLabel, sinceLast == null ? t('log.noLastPeriod') : t('log.sinceLast', { n: sinceLast })].join(' · ')
        : [dateLabel, info ? t(`day.phase.${info.phase}`) : null, info ? t('day.cycleDay', { n: info.cycleDay }) : null].filter(Boolean).join(' · ');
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
        a11yHint={t('log.longPressA11y')}
      />
    ));

  const showFlow = mode === 'cycle' || mode === 'ttc' || mode === 'perimenopause';

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('day.close')} hitSlop={12} onPress={() => router.back()} style={styles.closeBtn}>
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
        {!q && (
          <Section title={`⭐ ${t('log.favorites')}`} right={t('log.editList')} onRight={() => setEditFavs(true)}>
            {favorites.length > 0 ? <View style={styles.tiles}>{tiles(favorites)}</View> : <Text style={styles.muted}>{t('log.favoritesEmpty')}</Text>}
          </Section>
        )}

        <View style={styles.search}>
          <Feather name="search" size={14} color={palette.ink500} />
          {/* Madde 13: iOS'ta uzun yer tutucu harf aralığı açılarak çiziliyordu → kendi yer tutucumuz. */}
          <View style={{ flex: 1, justifyContent: 'center' }}>
            {!query && (
              <Text style={styles.searchPlaceholder} numberOfLines={1} pointerEvents="none">
                {t('log.search')}
              </Text>
            )}
            <TextInput value={query} onChangeText={setQuery} style={styles.searchInput} accessibilityLabel={t('log.search')} />
          </View>
        </View>

        {!q && <Text style={styles.tipBanner}>💡 {t('log.longPressHint')}</Text>}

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
            if (c.id === 'pregRed') {
              // ⚕️ Hareketler ~18–22. haftada hissedilmeye başlar: öncesinde "hareket azaldı" anlamsız.
              const shown = tiles(c.items.map((i) => i.id).filter((id) => id !== 'preg.lessMovement' || (preg?.week ?? 40) >= 20));
              if (!shown.length) return null;
              return (
                <View key={c.id} style={styles.redSection}>
                  <Text style={styles.redTitle}>{c.emoji} {t('log.cat.pregRed')}</Text>
                  <Text style={styles.redNote}>{t('log.pregRedNote')}</Text>
                  <View style={styles.tiles}>{shown}</View>
                </View>
              );
            }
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
            const section = (
              <Section key={c.id} title={`${c.emoji} ${t(`log.cat.${c.id}`)}`} right={n ? t('log.selected', { n }) : undefined}>
                <View style={styles.tiles}>{shown}</View>
              </Section>
            );
            // Sayaçlar 28. haftadan (Doğum sekmesindeki kilitle aynı); öncesinde kısa yol gösterilmez.
            if (c.id !== 'pregnancy' || q || (preg?.week ?? 40) < 28) return section;
            // K4 "Bebek & kasılmalar": sayaçlara kısa yol
            return (
              <View key={c.id} style={{ gap: 12 }}>
                {section}
                <Section title={`👶 ${t('log.babyCard')}`}>
                  <Pressable accessibilityRole="link" onPress={() => router.push('/tools/kicks')} style={styles.linkRow}>
                    <Text style={styles.linkText}>👶 {t('log.countKicks')} →</Text>
                  </Pressable>
                  <Pressable accessibilityRole="link" onPress={() => router.push('/tools/contractions')} style={styles.linkRow}>
                    <Text style={styles.linkText}>⏱️ {t('log.openContractions')} →</Text>
                  </Pressable>
                </Section>
              </View>
            );
          })}

        {!q && (
          <Section title={`📏 ${t('log.measure')}`}>
            <View style={styles.measures}>
              {(mode !== 'perimenopause' || bbt !== '') && <TextInput value={bbt} onChangeText={setBbt} keyboardType="decimal-pad" placeholder={`🌡️ ${t('log.bbt')}`} placeholderTextColor={palette.ink500} style={styles.measure} accessibilityLabel={t('log.bbt')} />}
              <TextInput value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder={`⚖️ ${t('log.weight')}`} placeholderTextColor={palette.ink500} style={styles.measure} accessibilityLabel={t('log.weight')} />
              <Pressable accessibilityRole="button" onPress={() => setWater((w) => (w >= 8 ? 0 : w + 1))} style={styles.measure}>
                <Text style={styles.measureText}>💧 {t('log.water', { n: water })}</Text>
              </Pressable>
            </View>
            {(mode === 'perimenopause' || mode === 'pregnancy') && (
              <View style={styles.measures}>
                <TextInput value={bpSys} onChangeText={setBpSys} keyboardType="number-pad" maxLength={3} placeholder={`🩺 ${t('log.bpSys')}`} placeholderTextColor={palette.ink500} style={styles.measure} accessibilityLabel={t('log.bpSys')} />
                <TextInput value={bpDia} onChangeText={setBpDia} keyboardType="number-pad" maxLength={3} placeholder={t('log.bpDia')} placeholderTextColor={palette.ink500} style={styles.measure} accessibilityLabel={t('log.bpDia')} />
                <TextInput value={sleepH} onChangeText={setSleepH} keyboardType="decimal-pad" maxLength={4} placeholder={`😴 ${t('log.sleepHours')}`} placeholderTextColor={palette.ink500} style={styles.measure} accessibilityLabel={t('log.sleepHours')} />
              </View>
            )}
            {mode === 'perimenopause' && (
              <Pressable accessibilityRole="link" onPress={() => router.push('/tools/medications')} style={styles.medLink}>
                <Text style={styles.medLinkText}>💊 {t('meds.link')} ›</Text>
              </Pressable>
            )}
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
        {save.isError && <Text style={styles.error}>{t('log.error')}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        <Button label={count ? t('log.save', { count }) : t('log.saveEmpty')} onPress={submit} loading={save.isPending} disabled={!!warn} />
      </View>

      <WarningSheet id={warn} onClose={() => { setSawWarning(true); setWarn(null); }} />
      {askPeriod && (
        <Modal visible transparent animationType="slide" onRequestClose={() => answerPeriod(false)}>
          <View style={styles.scrim}>
            <View style={styles.sheet} accessibilityViewIsModal>
              <View style={styles.grabber} />
              <Text style={styles.sheetTitle} accessibilityRole="header">🩸 {t('log.askPeriod.title')}</Text>
              <Text style={styles.sheetIntro}>{t('log.askPeriod.body')}</Text>
              <Button label={t('log.askPeriod.yes')} onPress={() => answerPeriod(true)} loading={savePeriods.isPending} />
              <Button label={t('log.askPeriod.no')} kind="ghost" onPress={() => answerPeriod(false)} />
            </View>
          </View>
        </Modal>
      )}
      <SeveritySheet id={sevFor} value={sevFor ? entries[sevFor] ?? 0 : 0} onPick={pickSeverity} onClose={() => setSevFor(null)} />
      {editFavs && <FavoritesEditor mode={mode} initial={favorites} onClose={() => setEditFavs(false)} />}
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
          <Text style={styles.sheetIntro}>{t(id.startsWith('preg.') ? 'log.warn.introPreg' : 'log.warn.intro')}</Text>
          {items.map((s) => (
            <Text key={s} style={styles.bullet}>
              • {s}
            </Text>
          ))}
          <View style={styles.emergency}>
            <Text style={styles.emergencyText}>🚨 {t('log.warn.emergency')}</Text>
          </View>
          <Button label={t('log.warn.call')} kind="light" onPress={() => Linking.openURL('tel:112')} />
          {features.expert && (
          <Button
            label={`👩‍⚕️ ${t('expert.askDoctor')}`}
            kind="soft"
            onPress={() => {
              onClose();
              router.push('/expert');
            }}
          />
          )}
          <Button label={t('log.warn.ok')} kind="ghost" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

/** K2: uzun basınca şiddet seçimi. */
function SeveritySheet({ id, value, onPick, onClose }: { id: string | null; value: number; onPick: (id: string, level: number) => void; onClose: () => void }) {
  const { t } = useTranslation();
  if (!id) return null;
  const levels = Array.from({ length: MAX_SEVERITY }, (_, i) => i + 1);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={t('day.close')}>
        <Pressable style={styles.sheet} accessibilityViewIsModal onPress={() => undefined}>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle} accessibilityRole="header">
            {ALL_ITEMS[id]?.emoji} {t(`log.item.${id}`)}
          </Text>
          <Text style={styles.sheetIntro}>{t('log.severity.title')}</Text>
          <View style={styles.sevRow}>
            {levels.map((l) => (
              <Pressable
                key={l}
                accessibilityRole="radio"
                accessibilityState={{ selected: value === l }} aria-selected={value === l}
                onPress={() => onPick(id, l)}
                style={[styles.sevOpt, value === l && styles.sevOptOn]}
              >
                <View style={styles.sevDots}>
                  {levels.map((d) => (
                    <View key={d} style={[styles.sevDot, d <= l && styles.sevDotOn]} />
                  ))}
                </View>
                <Text style={[styles.sevLabel, value === l && styles.sevLabelOn]}>{t(`log.severity.l${l}`)}</Text>
              </Pressable>
            ))}
          </View>
          {value > 0 && <Button label={t('log.severity.remove')} kind="ghost" onPress={() => onPick(id, 0)} />}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** K6: "Listeni düzenle" — sık kullanılan belirtiler (en fazla MAX_FAVORITES). */
function FavoritesEditor({ mode, initial, onClose }: { mode: Mode; initial: string[]; onClose: () => void }) {
  const { t } = useTranslation();
  const update = useUpdateProfile();
  const [sel, setSel] = useState<string[]>(initial);
  const toggle = (id: string) =>
    setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= MAX_FAVORITES ? s : [...s, id]));
  const save = () => update.mutate({ favorite_symptoms: sel }, { onSuccess: onClose });
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('day.close')} hitSlop={12} onPress={onClose} style={styles.closeBtn}>
            <Feather name="x" size={20} color={palette.ink600} />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={styles.title} accessibilityRole="header">
              {t('log.editList')}
            </Text>
            <Text style={styles.sub}>{t('log.favCount', { n: sel.length, max: MAX_FAVORITES })}</Text>
          </View>
          <View style={{ width: 20 }} />
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          {categoriesFor(mode)
            .filter((c) => !c.hidden)
            .map((c) => (
              <Section key={c.id} title={`${c.emoji} ${t(`log.cat.${c.id}`)}`}>
                <View style={styles.tiles}>
                  {c.items.map((i) => (
                    <SymptomTile key={i.id} emoji={i.emoji} label={t(`log.item.${i.id}`)} severity={sel.includes(i.id) ? 1 : 0} onPress={() => toggle(i.id)} />
                  ))}
                </View>
              </Section>
            ))}
          {update.isError && <Text style={styles.error}>{t('log.error')}</Text>}
        </ScrollView>
        <View style={styles.footer}>
          <Button label={t('common.save')} onPress={save} loading={update.isPending} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  medLink: { paddingVertical: 12 },
  medLinkText: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.violet600 },
  redSection: { backgroundColor: '#FFF3F4', borderWidth: 1, borderColor: '#F8D0D6', borderRadius: 22, padding: 15, gap: 10 },
  redTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#B4233F' },
  redNote: { fontFamily: fonts.medium, fontSize: 12.5, color: '#8A2A3E' },
  linkRow: { backgroundColor: '#F3EEFD', borderRadius: 14, paddingHorizontal: 13, paddingVertical: 11 },
  linkText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#6D28D9' },
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: palette.white },
  headerText: { flex: 1, alignItems: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  body: { padding: 15, gap: 12, paddingBottom: 30 },
  section: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 12 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  sectionRight: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.rose500, paddingVertical: 12, paddingLeft: 12 },
  closeBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, justifyContent: 'flex-start' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: palette.white, borderRadius: 14, paddingHorizontal: 12 },
  searchPlaceholder: { position: 'absolute', left: 0, right: 0, fontFamily: fonts.medium, fontSize: 14, color: palette.ink500 },
  searchInput: { height: 44, fontFamily: fonts.medium, fontSize: 14, color: palette.ink800 },
  muted: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  measures: { flexDirection: 'row', gap: spacing.sm },
  measure: { flex: 1, height: 40, borderRadius: 20, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 10, justifyContent: 'center', fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink800 },
  measureText: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink800 },
  note: { backgroundColor: palette.white, borderRadius: radius.md, padding: 12, minHeight: 56, fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink800 },
  hint: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
  tipBanner: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink600, backgroundColor: '#FFF6E5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  error: { fontFamily: fonts.medium, fontSize: 13, color: palette.red600, textAlign: 'center' },
  footer: { padding: 15, backgroundColor: palette.white },
  scrim: { flex: 1, backgroundColor: 'rgba(27,31,50,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: palette.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 10, paddingBottom: 34 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: palette.line },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  sheetIntro: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
  bullet: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink800 },
  emergency: { backgroundColor: palette.rose100, borderRadius: 12, padding: 12 },
  sevRow: { flexDirection: 'row', gap: 8 },
  sevOpt: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: 14, borderWidth: 1, borderColor: palette.line },
  sevOptOn: { borderColor: palette.rose500, backgroundColor: palette.rose100 },
  sevDots: { flexDirection: 'row', gap: 4 },
  sevDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: palette.line },
  sevDotOn: { backgroundColor: palette.rose500 },
  sevLabel: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink600 },
  sevLabelOn: { fontFamily: fonts.extrabold, color: palette.rose700 },
  emergencyText: { fontFamily: fonts.bold, fontSize: 13, color: palette.red600 },
});
