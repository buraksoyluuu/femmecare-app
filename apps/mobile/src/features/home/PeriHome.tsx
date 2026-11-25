import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useToolList, useToolMutations } from '@/features/tools/api';
import { periToday, splitTags } from '@/features/tools/peri';
import { HotFlashDetailSheet, MorningCheck } from '@/features/tools/PeriQuick';
import { daysBetween, parseISODate, toISODate } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

const WEEKDAYS = { tr: ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'], en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] };

/**
 * PM1/P1 perimenopoz Bugün: günün sıcak basması sayısı, tek dokunuşla kayıt, bugünkü kayıtlar, serinleme,
 * Luna örüntü kartı, tetikleyiciler, son 7 gece uyku ve son regl sayacı. ⚕️ Bilgilendirme amaçlıdır.
 */
export function PeriHome({ lastPeriodStart }: { lastPeriodStart: string | null }) {
  const { t, i18n } = useTranslation();
  const events = useToolList('peri_events', { limit: 500 });
  const { insert } = useToolMutations('peri_events');
  const [detail, setDetail] = useState<{ id: string; at: string } | null>(null);
  const [morning, setMorning] = useState(false);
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

  const plusOne = async () => {
    const at = new Date().toISOString();
    const row = await insert.mutateAsync({ kind: 'hot_flash', at, intensity: 2 });
    setDetail({ id: row.id, at });
  };

  return (
    <View style={{ gap: 12 }}>
      {/* Üst kart */}
      <View style={styles.hero}>
        <Text style={styles.heroKicker}>{t('periHome.kicker')}</Text>
        <Text style={styles.heroTitle}>{t('periHome.today', { count: s.todayCount })}</Text>
        <Text style={styles.heroSub}>
          {s.diff === 0
            ? t('periHome.same', { avg: s.avg7 })
            : t(s.diff < 0 ? 'periHome.less' : 'periHome.more', { n: Math.abs(s.diff), avg: s.avg7 })}
        </Text>
        <View style={styles.heroRow}>
          <Pressable accessibilityRole="button" onPress={() => router.push('/tools/peri')} style={styles.heroBtnGlass}>
            <Text style={styles.heroBtnGlassText}>{t('periHome.analysis')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} style={styles.heroBtn}>
            <Text style={styles.heroBtnText}>{t('periHome.logToday')}</Text>
          </Pressable>
        </View>
      </View>

      {/* Hızlı kayıt */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{t('periHome.quick')}</Text>
          <Text style={styles.muted}>{t('periHome.oneTap')}</Text>
        </View>
        <View style={styles.quickRow}>
          <Quick emoji="🔥" label={t('periHome.hotFlash')} onPress={plusOne} accent />
          <Quick emoji="💦" label={t('tools.peri.nightSweat')} onPress={() => insert.mutate({ kind: 'night_sweat', at: new Date().toISOString(), intensity: 2 })} />
          <Quick emoji="😴" label={t('periHome.sleep')} onPress={() => setMorning(true)} />
          <Quick emoji="🎢" label={t('periHome.mood')} onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} />
        </View>
        {todays.length > 0 && (
          <View style={{ gap: 6, marginTop: 4 }}>
            <Text style={styles.muted}>{t('periHome.entries', { count: todays.length })}</Text>
            {todays.map((e) => (
              <View key={e.id} style={styles.entry}>
                <Text style={styles.entryTime}>{new Date(e.at).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}</Text>
                <Text style={styles.entryText}>
                  {e.kind === 'hot_flash' ? '🔥' : '💦'} {t(`log.severity.l${e.intensity}`)}
                  {splitTags(e.trigger_tag).map((g) => ` · ${t(`tools.peri.triggers.${g}`)}`).join('')}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {morning && (
        <MorningCheck
          onDone={() => {
            setMorning(false);
            void AsyncStorage.setItem('fc.peri.morning', todayIso);
          }}
        />
      )}

      {/* Serinleme */}
      <Pressable accessibilityRole="button" onPress={() => router.push('/tools/cooling')} style={styles.cool}>
        <Text style={{ fontSize: 22 }}>🧊</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{t('tools.peri.cool.cta')}</Text>
          <Text style={styles.muted}>{t('tools.peri.cool.ctaSub')}</Text>
        </View>
        <Text style={styles.coolBtn}>{t('periHome.start')}</Text>
      </Pressable>

      {/* Luna örüntü */}
      {s.afternoonPct != null && s.afternoonPct >= 50 && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/peri')} style={styles.luna}>
          <Text style={styles.lunaKicker}>{t('periHome.lunaKicker')}</Text>
          <Text style={styles.cardTitle}>{t('periHome.afternoonTitle')}</Text>
          <Text style={styles.muted}>{t('periHome.afternoonBody', { pct: s.afternoonPct })}</Text>
          <Text style={styles.link}>{t('periHome.seeTriggers')} →</Text>
        </Pressable>
      )}

      {/* Tetikleyiciler */}
      {s.triggers.length > 0 && (
        <View style={styles.card}>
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
        </View>
      )}

      {/* Uyku · son 7 gece */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('periHome.sleepTitle')}</Text>
        <View style={styles.nights}>
          {s.nights.map((n) => (
            <View key={n.date} style={styles.night}>
              <Text style={styles.nightDay}>{WEEKDAYS[lang][parseISODate(n.date).getDay()]}</Text>
              <View style={[styles.nightDot, n.quality != null && { backgroundColor: palette.violet100 }]}>
                <Text style={{ fontSize: 13 }}>{n.sweat ? '💦' : n.quality != null ? '✓' : ''}</Text>
              </View>
            </View>
          ))}
        </View>
        <Text style={styles.muted}>{t('periHome.sleepSub', { n: s.nights.filter((x) => x.sweat).length })}</Text>
      </View>

      {/* Son regl */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>{t('periHome.lastPeriod')}</Text>
          <Text style={styles.big}>{sinceLast != null ? t('periHome.daysAgo', { count: sinceLast }) : '—'}</Text>
        </View>
        <Text style={styles.muted}>{t('periHome.menopauseNote')}</Text>
        <Pressable accessibilityRole="link" onPress={() => router.push('/(tabs)/calendar')}>
          <Text style={styles.link}>{t('periHome.toCalendar')} ›</Text>
        </Pressable>
      </View>

      <HotFlashDetailSheet eventId={detail?.id ?? null} at={detail?.at ?? null} onClose={() => setDetail(null)} />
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
  hero: { backgroundColor: '#B65A3C', borderRadius: 22, padding: 18, gap: 6 },
  heroKicker: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.8, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' },
  heroTitle: { fontFamily: fonts.extrabold, fontSize: 24, color: palette.white },
  heroSub: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.9)' },
  heroRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  heroBtnGlass: { flex: 1, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, paddingVertical: 11, alignItems: 'center' },
  heroBtnGlassText: { fontFamily: fonts.bold, fontSize: 13, color: palette.white },
  heroBtn: { flex: 1, backgroundColor: palette.white, borderRadius: 14, paddingVertical: 11, alignItems: 'center' },
  heroBtnText: { fontFamily: fonts.extrabold, fontSize: 13, color: '#B65A3C' },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  muted: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink500 },
  quickRow: { flexDirection: 'row', gap: 8 },
  quick: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, backgroundColor: palette.ink50 },
  quickAccent: { backgroundColor: palette.rose100 },
  quickText: { fontFamily: fonts.bold, fontSize: 10.5, color: palette.ink700, textAlign: 'center' },
  entry: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  entryTime: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink800, width: 44 },
  entryText: { flex: 1, fontFamily: fonts.medium, fontSize: 12, color: palette.ink700 },
  cool: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#E6F3FB', borderRadius: 18, padding: 14 },
  coolBtn: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.white, backgroundColor: '#3D8FC2', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, overflow: 'hidden' },
  luna: { backgroundColor: palette.violet50, borderRadius: 18, padding: 14, gap: 4 },
  lunaKicker: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 0.8, color: palette.violet600 },
  link: { fontFamily: fonts.bold, fontSize: 12, color: palette.violet600, marginTop: 2 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { width: 96, fontFamily: fonts.semibold, fontSize: 12, color: palette.ink700 },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: palette.ink100, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: '#E08A5A' },
  barPct: { width: 40, textAlign: 'right', fontFamily: fonts.bold, fontSize: 12, color: palette.ink800 },
  note: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500 },
  nights: { flexDirection: 'row', justifyContent: 'space-between' },
  night: { alignItems: 'center', gap: 4 },
  nightDay: { fontFamily: fonts.semibold, fontSize: 10.5, color: palette.ink500 },
  nightDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: palette.ink50, alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
});
