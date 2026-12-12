import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';

import { MyLuna } from '@/features/rewards/MyLuna';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import { useToolList, useToolMutations } from '@/features/tools/api';
import { groupEntries, isQuickDuplicate, PERI_ICON, periToday, splitTags, type VasoKind } from '@/features/tools/peri';
import { Dialog } from '@/features/cycle/components';
import { track } from '@/features/analytics';
import { HotFlashDetailSheet, MorningCheck } from '@/features/tools/PeriQuick';
import { daysBetween, parseISODate, toISODate } from '@/features/onboarding/model';
import { brandGradient, fonts, palette } from '@/theme/tokens';
import { usePeriReminders } from '@/features/tools/periReminders';
import { syncHotFlashWidget } from '@/widgets/sync';

const WEEKDAYS = { tr: ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'], en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] };

/**
 * PM1/P1 perimenopoz Bugün: günün sıcak basması sayısı, tek dokunuşla kayıt, bugünkü kayıtlar, serinleme,
 * Luna örüntü kartı, tetikleyiciler, son 7 gece uyku ve son regl sayacı. ⚕️ Bilgilendirme amaçlıdır.
 */
export function PeriHome({ lastPeriodStart, periRange, lunaSays }: { lastPeriodStart: string | null; periRange?: string | null; lunaSays?: string | null }) {
  const { t, i18n } = useTranslation();
  const events = useToolList('peri_events', { limit: 500 });
  const { insert, remove } = useToolMutations('peri_events');
  const [detail, setDetail] = useState<{ id: string; at: string; kind: string; intensity: number; trigger_tag: string | null } | null>(null);
  // Madde 4: 5 sn "Kaydedildi · Geri al" + 60 sn içinde aynı tür için onay.
  const [snack, setSnack] = useState<{ id: string; at: string; kind: VasoKind } | null>(null);
  const [confirmKind, setConfirmKind] = useState<VasoKind | null>(null);
  useEffect(() => {
    if (!snack) return;
    const tm = setTimeout(() => setSnack(null), 5000);
    return () => clearTimeout(tm);
  }, [snack]);
  const params = useLocalSearchParams<{ morning?: string }>();
  const [morningState, setMorning] = useState(false);
  const morning = morningState || params.morning === '1'; // PM4 bildiriminden açılır
  const today = new Date();
  const todayIso = toISODate(today);
  const s = periToday(events.data ?? [], today);
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const lang = i18n.language === 'tr' ? 'tr' : 'en';
  const sinceLast = lastPeriodStart ? daysBetween(parseISODate(lastPeriodStart), today) : null;
  const todays = (events.data ?? [])
    .filter((e) => e.kind !== 'sleep_check' && toISODate(new Date(e.at)) === todayIso)
    .sort((a, b) => a.at.localeCompare(b.at));

  useEffect(() => {
    void AsyncStorage.getItem('fc.peri.morning').then((d) => setMorning(d !== todayIso && new Date().getHours() < 14));
  }, [todayIso]);

  // PM6 widget: bekleyen "+1"leri kaydet, sayıyı güncelle (uygulama açılınca ve öne gelince).
  const iconOnly = usePeriReminders((x) => x.widgetIconOnly);
  const todayCount = s.todayHot; // widget yalnızca sıcak basmasını sayar
  useEffect(() => {
    if (!events.data) return;
    const run = () => {
      void syncHotFlashWidget({ todayCount, insert: insert.mutateAsync, iconOnly, labelHot: t('periHome.widgetHot'), labelToday: t('periHome.widgetToday') });
    };
    run();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') run();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.data, iconOnly, todayCount]);

  const addVaso = async (kind: VasoKind, force = false) => {
    if (!force && isQuickDuplicate(events.data ?? [], kind)) return setConfirmKind(kind);
    const at = new Date().toISOString();
    const row = await insert.mutateAsync({ kind, at, intensity: 2 });
    setSnack({ id: row.id, at, kind });
    track('log_saved', { kind, source: 'peri_quick' });
  };
  const undo = async () => {
    if (!snack) return;
    const id = snack.id;
    setSnack(null);
    await remove.mutateAsync(id);
  };

  const rated = s.nights.filter((n) => n.quality != null);
  const avgQ = rated.length ? Math.round((rated.reduce((x, n) => x + (n.quality ?? 0), 0) / rated.length) * 10) / 10 : null;
  const sweaty = s.nights.filter((x) => x.sweat).length;

  return (
    <View style={{ gap: 12, marginHorizontal: 15 }}>
      {/* Üst kart */}
      <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={styles.heroLuna}>
          <MyLuna size={60} />
        </View>
        <Text style={styles.heroKicker}>{t('periHome.kicker')}</Text>
        <Text style={styles.heroTitle}>{t(`periHome.level.${s.level}`)}</Text>
        {s.todayCount > 0 && (
          <Text style={styles.heroCount}>
            {PERI_ICON.hot_flash} {t('periHome.countHot', { count: s.todayHot })} · {PERI_ICON.night_sweat} {t('periHome.countSweat', { count: s.todaySweat })}
          </Text>
        )}
        <Text style={styles.heroSub}>
          {s.todayCount === 0 && !s.avg7
            ? t('periHome.firstHint')
            : s.diff === 0
            ? t('periHome.same', { avg: s.avg7 })
            : t(s.diff < 0 ? 'periHome.less' : 'periHome.more', { n: Math.abs(s.diff), avg: s.avg7 })}
        </Text>
        {s.level === 'intense' && (
          <Pressable accessibilityRole="link" onPress={() => router.push('/(tabs)/relief')}>
            <Text style={styles.heroLink}>❄️ {t('periHome.intenseTip')} ›</Text>
          </Pressable>
        )}
        <View style={styles.heroRow}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/tools/peri')} style={styles.heroBtnGlass}>
            <Text style={styles.heroBtnGlassText}>{t('periHome.analysis')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} style={styles.heroBtn}>
            <Text style={styles.heroBtnText}>{t('periHome.logToday')}</Text>
          </Pressable>
        </View>
        {lunaSays ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/luna')} hitSlop={6}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: palette.white, marginTop: 8 }} numberOfLines={2}>
              🌙 {lunaSays} <Text style={{ fontFamily: fonts.extrabold, textDecorationLine: 'underline' }}>{t('today.lunaAsk')} ›</Text>
            </Text>
          </Pressable>
        ) : null}
      </LinearGradient>

      {/* Hızlı kayıt */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{t('periHome.quick')}</Text>
          <Text style={styles.muted}>{t('periHome.oneTap')}</Text>
        </View>
        <View style={styles.quickRow}>
          <Quick emoji={PERI_ICON.hot_flash} label={t('periHome.hotFlash')} onPress={() => addVaso('hot_flash')} accent />
          <Quick emoji={PERI_ICON.night_sweat} label={t('periHome.nightSweatPlus')} onPress={() => addVaso('night_sweat')} />
          <Quick emoji="🌙" label={t('periHome.sleep')} onPress={() => setMorning(true)} />
          <Quick emoji="🎢" label={t('periHome.mood')} onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} />
        </View>
        <View style={styles.quickRow}>
          <Quick emoji="🦴" label={t('log.item.peri.jointPain')} onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} />
          <Quick emoji="🌵" label={t('log.item.vaginalDryness')} onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} />
          <Quick emoji="💊" label={t('meds.kind.hrt')} onPress={() => router.push('/tools/medications')} />
          <Quick emoji="🩺" label={t('periHome.bp')} onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} />
        </View>
      </View>

      {snack && (
        <View style={styles.snack} accessibilityLiveRegion="polite">
          <Text style={styles.snackText}>{PERI_ICON[snack.kind]} {t('periHome.saved')}</Text>
          <Pressable accessibilityRole="button" onPress={() => { const sn = snack; setSnack(null); setDetail({ id: sn.id, at: sn.at, kind: sn.kind, intensity: 2, trigger_tag: null }); }} hitSlop={8}>
            <Text style={styles.snackBtn}>{t('periHome.addDetail')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={undo} hitSlop={8}>
            <Text style={styles.snackBtn}>{t('periHome.undo')}</Text>
          </Pressable>
        </View>
      )}

      {/* Bugün zaman çizelgesi */}
      {todays.length > 0 && (
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{t('periHome.todayTitle')}</Text>
            <Text style={styles.muted}>{t('periHome.entries', { count: todays.length })}</Text>
          </View>
          {groupEntries(todays).map((e) => (
            <Pressable
              key={e.id}
              accessibilityRole="button"
              accessibilityHint={t('periHome.longPressHint')}
              onLongPress={() => setDetail({ id: e.id, at: e.at, kind: e.kind, intensity: e.intensity, trigger_tag: e.trigger_tag })}
              onPress={() => setDetail({ id: e.id, at: e.at, kind: e.kind, intensity: e.intensity, trigger_tag: e.trigger_tag })}
              style={styles.entry}
            >
              <Text style={styles.entryTime}>{new Date(e.at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</Text>
              <Text style={styles.entryText}>
                {PERI_ICON[e.kind] ?? '•'} {t(`periHome.kind.${e.kind}`)} · {t(`log.severity.l${e.intensity}`)}
                {e.count > 1 ? `  ×${e.count}` : ''}
              </Text>
              <Text style={styles.entryTags} numberOfLines={1}>{splitTags(e.trigger_tag).map((g) => t(`tools.peri.triggers.${g}`)).join(' · ')}</Text>
            </Pressable>
          ))}
          <Text style={styles.note}>{t('periHome.longPressHint')}</Text>
        </View>
      )}

      {morning && (
        <MorningCheck
          onDone={() => {
            setMorning(false);
            if (params.morning) router.setParams({ morning: '' });
            void AsyncStorage.setItem('fc.peri.morning', todayIso);
          }}
        />
      )}

      {/* Serinleme (PM3) */}
      <Pressable accessibilityRole="button" onPress={() => router.push('/tools/cooling')}>
        <LinearGradient colors={['#7DB7EC', '#3F74D6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.cool}>
          <View style={{ flex: 1 }}>
            <Text style={styles.coolTitle}>{t('tools.peri.cool.cta')}</Text>
            <Text style={styles.coolSub}>{t('tools.peri.cool.ctaSub')}</Text>
          </View>
          <Text style={styles.coolBtn}>{t('periHome.start')}</Text>
        </LinearGradient>
      </Pressable>

      {/* Luna örüntü */}
      {s.afternoonPct != null && s.afternoonPct >= 50 && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/peri')} style={styles.luna}>
          <Luna size={52} bg="transparent" />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.lunaKicker}>{t('periHome.lunaKicker')}</Text>
            <Text style={styles.cardTitle}>{t('periHome.afternoonTitle')}</Text>
            <Text style={styles.muted}>{t('periHome.afternoonBody', { pct: s.afternoonPct })}</Text>
            <Text style={styles.link}>{t('periHome.seeTriggers')} →</Text>
          </View>
        </Pressable>
      )}

      {/* Tetikleyiciler (PM5) */}
      {s.triggers.length > 0 && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/peri')} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>{t('periHome.triggers')}</Text>
            <Text style={styles.muted}>{t('periHome.triggersSub', { n: s.total30 })}</Text>
          </View>
          {s.triggers.map((g) => (
            <View key={g.tag} style={styles.barRow}>
              <Text style={styles.barLabel}>{t(`tools.peri.triggers.${g.tag}`)}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${Math.max(4, g.pct)}%` }]} />
              </View>
              <Text style={styles.barPct}>%{g.pct}</Text>
            </View>
          ))}
          <Text style={styles.note}>{t('periHome.triggersNote')}</Text>
        </Pressable>
      )}

      {/* Uyku · son 7 gece */}
      <Pressable accessibilityRole="button" onPress={() => setMorning(true)} style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{new Date().getHours() < 5 ? t('tools.peri.morning.titleNight') : t('periHome.sleepTitleShort')}</Text>
          <Text style={styles.muted}>{t('periHome.last7')}</Text>
        </View>
        <View style={styles.nights}>
          {s.nights.map((n) => (
            <View key={n.date} style={styles.night}>
              <Text style={styles.sweat}>{n.sweat ? '💦' : ' '}</Text>
              <View style={styles.barBox}>
                <View style={[styles.sleepBar, { height: n.quality != null ? 18 + n.quality * 12 : 10 }, n.quality != null && n.quality <= 2 && styles.sleepBarLow, n.quality == null && styles.sleepBarEmpty]} />
              </View>
              <Text style={styles.nightDay}>{WEEKDAYS[lang][parseISODate(n.date).getDay()]}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.sleepSub}>{avgQ != null ? t('periHome.sleepAvg', { q: avgQ, n: sweaty }) : t('periHome.sleepSub', { n: sweaty })}</Text>
      </Pressable>

      <Pressable accessibilityRole="link" onPress={() => router.push('/tools/peri-doctor')} style={styles.remLink}>
        <Text style={styles.link}>🩺 {t('tools.periDoctor.card')} ›</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => router.push('/tools/peri-reminders')} style={styles.remLink}>
        <Text style={styles.link}>⏰ {t('tools.peri.rem.link')} ›</Text>
      </Pressable>

      {/* Son regl */}
      <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/calendar')} style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{t('periHome.lastPeriod')}</Text>
          <Text style={styles.muted}>{sinceLast != null ? t('periHome.daysAgo', { count: sinceLast }) : periRange ? t(`ob.ob5p.${periRange}`) : '—'}</Text>
        </View>
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(3, ((sinceLast ?? 0) / 365) * 100))}%` }]} />
        </View>
        <Text style={styles.muted}>{t('periHome.menopauseNote')}</Text>
        {sinceLast != null && sinceLast >= 365 && <Text style={styles.redFlag}>⚠️ {t('periHome.postMenoBleed')}</Text>}
      </Pressable>

      <HotFlashDetailSheet
        key={detail?.id ?? 'none'}
        eventId={detail?.id ?? null}
        at={detail?.at ?? null}
        kind={detail?.kind}
        initial={detail ? { intensity: detail.intensity, tags: splitTags(detail.trigger_tag) } : undefined}
        onDelete={detail ? async () => { await remove.mutateAsync(detail.id); setDetail(null); } : undefined}
        onClose={() => setDetail(null)}
      />


      <Dialog
        visible={!!confirmKind}
        icon={confirmKind ? PERI_ICON[confirmKind] : '•'}
        iconBg="#FFF1E3"
        title={t('periHome.dupTitle')}
        body={t('periHome.dupBody', { kind: confirmKind ? t(`periHome.kind.${confirmKind}`).toLocaleLowerCase(i18n.language === 'tr' ? 'tr-TR' : 'en-GB') : '' })}
        actions={[
          { label: t('periHome.dupYes'), kind: 'primary', onPress: () => { const k = confirmKind!; setConfirmKind(null); void addVaso(k, true); } },
          { label: t('common.cancel'), kind: 'ghost', onPress: () => setConfirmKind(null) },
        ]}
      />
    </View>
  );
}

function Quick({ emoji, label, onPress, accent }: { emoji: string; label: string; onPress: () => void; accent?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.quick, accent && styles.quickAccent]}>
      <Text style={{ fontSize: 22 }}>{emoji}</Text>
      <Text style={[styles.quickText, accent && { color: palette.rose700 }]} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: 18, gap: 6, overflow: 'hidden' },
  heroLuna: { position: 'absolute', right: 10, top: -2 },
  heroKicker: { alignSelf: 'flex-start', fontFamily: fonts.bold, fontSize: 14, color: palette.white, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 21, color: palette.white, marginTop: 4, paddingRight: 60 },
  heroCount: { fontFamily: fonts.bold, fontSize: 15.5, color: palette.white },
  heroLink: { fontFamily: fonts.extrabold, fontSize: 15.5, color: palette.white, textDecorationLine: 'underline', marginTop: 4 },
  snack: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: palette.ink800, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  snackText: { flex: 1, fontFamily: fonts.bold, fontSize: 15.5, color: palette.white },
  snackBtn: { fontFamily: fonts.extrabold, fontSize: 15.5, color: '#FFC6D3' },
  heroSub: { fontFamily: fonts.medium, fontSize: 14, color: 'rgba(255,255,255,0.92)' },
  heroRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  heroBtnGlass: { flex: 1, backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 22, height: 44, alignItems: 'center', justifyContent: 'center' },
  heroBtnGlassText: { fontFamily: fonts.extrabold, fontSize: 15.5, color: palette.white },
  heroBtn: { flex: 1, backgroundColor: palette.white, borderRadius: 22, height: 44, alignItems: 'center', justifyContent: 'center' },
  heroBtnText: { fontFamily: fonts.extrabold, fontSize: 15.5, color: palette.rose500 },
  card: { backgroundColor: palette.white, borderRadius: 20, padding: 15, gap: 9 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  muted: { fontFamily: fonts.medium, fontSize: 14, color: '#62687C' },
  quickRow: { flexDirection: 'row', gap: 8 },
  quick: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, height: 70, borderRadius: 14, backgroundColor: '#F4F5F8' },
  quickAccent: { backgroundColor: '#FFF1E3', borderWidth: 1.5, borderColor: '#F2A24E' },
  quickText: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink700, textAlign: 'center' },
  entry: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  entryTime: { fontFamily: fonts.extrabold, fontSize: 14, color: '#C4621B', width: 40 },
  entryText: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  entryTags: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: '#62687C' },
  cool: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 15 },
  coolTitle: { fontFamily: fonts.extrabold, fontSize: 15.5, color: palette.white },
  coolSub: { fontFamily: fonts.medium, fontSize: 14, color: 'rgba(255,255,255,0.92)', marginTop: 3 },
  coolBtn: { fontFamily: fonts.extrabold, fontSize: 14, color: '#3F74D6', backgroundColor: palette.white, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, overflow: 'hidden' },
  luna: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#F3EEFD', borderRadius: 20, padding: 15 },
  lunaKicker: { fontFamily: fonts.extrabold, fontSize: 13.5, letterSpacing: 0.4, color: '#7C3AED' },
  link: { fontFamily: fonts.extrabold, fontSize: 14, color: '#7C3AED', marginTop: 2 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 92, fontFamily: fonts.semibold, fontSize: 14, color: palette.ink800 },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: '#EEF0F4', overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: '#F2A24E' },
  barPct: { width: 36, textAlign: 'right', fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  note: { fontFamily: fonts.medium, fontSize: 14, color: '#62687C' },
  nights: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 },
  night: { alignItems: 'center', gap: 4 },
  sweat: { fontSize: 14, height: 14 },
  barBox: { height: 80, justifyContent: 'flex-end' },
  sleepBar: { width: 20, borderRadius: 6, backgroundColor: '#8D9CF0' },
  sleepBarLow: { backgroundColor: '#C9D0FA' },
  sleepBarEmpty: { backgroundColor: '#EEF0F4' },
  nightDay: { fontFamily: fonts.semibold, fontSize: 14, color: '#62687C' },
  sleepSub: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink700 },
  remLink: { alignSelf: 'center', paddingVertical: 12, paddingHorizontal: 8 },
  redFlag: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 17, color: '#B4233F' },
  progress: { height: 8, borderRadius: 4, backgroundColor: '#EEF0F4', overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: '#F2A24E' },
});
