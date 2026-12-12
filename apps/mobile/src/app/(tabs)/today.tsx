import { features } from '@/config/features';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { AppHeader } from '@/components/AppHeader';
import { OfflineBanner } from '@/components/OfflineBanner';

import { Button } from '@/components/fc/Button';
import { groupStories, useStories, useStoryViews } from '@/features/content/api';
import { AdSlot } from '@/features/ads/AdSlot';
import { Coachmark } from '@/features/today/Coachmark';
import { TourTarget } from '@/features/tour/TourTarget';
import { LunaDressed } from '@/components/fc/LunaDressed';
import { MyLuna } from '@/features/rewards/MyLuna';
import { useMyLuna } from '@/features/rewards/useLunaLook';
import { useLog, useLogs, usePeriods, useProfile, useSaveLog, useSavePeriods } from '@/features/cycle/api';
import { useUpdateProfile } from '@/features/profile/api';
import * as Notifications from 'expo-notifications';
import { cycleStats, effectiveSettings } from '@/features/cycle/calendar';
import { PregnancyTestSheet } from '@/features/insights/PregnancyTest';
import { PeriHome } from '@/features/home/PeriHome';
import { PregnancyHome } from '@/features/home/PregnancyHome';
import { InsightCard } from '@/features/insights/InsightCard';
import { insightsFor, streak as streakOf } from '@/features/insights/model';
import { nextStreakGoal } from '@/features/rewards/api';
import { completedCycle } from '@/features/report/model';
import { partnerSummary, usePartner } from '@/features/partner/api';
import { useEntitlements, useIsAccount, useSetting } from '@/features/platform/api';
import { maybeOpenProactivePaywall } from '@/features/pro/paywall';
import type { PaywallCaps } from '@/features/pro/rules';
import { parseAvatar } from '@/features/rewards/api';
import { shadow } from '@/features/cycle/components';
import { toggleEntry } from '@/features/log/catalog';
import { addDays, toISODate, type Mode } from '@/features/onboarding/model';
import { modeConfig } from '@/features/mode/config';
import { showFertilityChance, youngCycleNote } from '@/features/onboarding/model';
import { heroFor, QUICK_ITEMS, storyTopicMeta, type Hero } from '@/features/today/model';
import { isAnonymous } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';
import { brandGradient, fonts, palette } from '@/theme/tokens';

/** Bugün (Figma S1 · 124:1250). */
export default function Today() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const { session } = useAuth();
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);

  const profile = useProfile();
  const updateProfile = useUpdateProfile();
  const mode = (profile.data?.mode ?? 'cycle') as Mode;
  const settings = {
    cycleLength: profile.data?.avg_cycle_length ?? 28,
    periodLength: profile.data?.avg_period_length ?? 5,
    regularity: profile.data?.regularity ?? 'unsure',
  };
  const periods = usePeriods(settings.periodLength);
  const todayLog = useLog(todayIso);
  const saveLog = useSaveLog();
  const [testOpen, setTestOpen] = useState(false);
  const savePeriods = useSavePeriods();
  const stories = useStories(i18n.language === 'tr' ? 'tr' : 'en', mode);
  const views = useStoryViews();
  const recentLogs = useLogs(toISODate(addDays(today, -140)), todayIso);
  const ent = useEntitlements();
  const account = useIsAccount();
  const partner = usePartner(account);
  const caps = useSetting<PaywallCaps>('paywall');
  const pro = ent.data?.pro ?? false;

  // Proaktif paywall: sıklık sınırlı; ekrana ilk girişte bir kez değerlendirilir.
  useEffect(() => {
    if (ent.isSuccess && caps.isSuccess) maybeOpenProactivePaywall(caps.data, pro);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ent.isSuccess, caps.isSuccess]);

  const myLunaPrefs = useMyLuna();
  const { width } = useWindowDimensions();

  if (profile.isLoading || periods.isLoading || (!profile.data && profile.isFetching)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.violet600} />
      </View>
    );
  }

  // Profil okunamadıysa yanlış modda (varsayılan döngü) ekran göstermek yerine tekrar dene.
  if (profile.isError && !profile.data) {
    return (
      <View style={styles.center}>
        <Text style={styles.errText}>{t('common.loadError')}</Text>
        <Button label={t('common.retry')} kind="soft" onPress={() => profile.refetch()} />
      </View>
    );
  }

  const hero = heroFor({ mode, periods: periods.data ?? [], profile: settings, pregnancyLmp: profile.data?.pregnancy_lmp ?? null, today });
  const fmt = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  const name = profile.data?.display_name?.trim();
  const entries = todayLog.data?.entries ?? {};
  const insights = insightsFor({
    mode,
    periods: periods.data ?? [],
    logs: recentLogs.data ?? [],
    cycleLength: effectiveSettings(cycleStats(periods.data ?? []), settings).cycleLength,
    today,
    pregnancyLmp: profile.data?.pregnancy_lmp,
  });
  const pSum = partnerSummary(partner.data);
  const streakDays = streakOf(recentLogs.data ?? [], today) || streakOf(recentLogs.data ?? [], addDays(today, -1));
  const loggedToday = (recentLogs.data ?? []).some((l) => l.log_date === todayIso);
  const streakGoal = nextStreakGoal(streakDays);
  // Madde 10: ayrı Luna balonu yerine hero içinde tek satır (dokununca Luna sohbeti).
  const lunaLine = !myLunaPrefs.home
    ? null
    : mode === 'pregnancy'
      ? t('today.lunaSays.pregnancy')
      : mode === 'perimenopause'
        ? t('today.lunaSays.peri')
        : 'phase' in hero
          ? // ⚕️ TTC'de luteal faz olası erken gebelik dönemi: bitki çayı yerine test hatırlatması.
            t(mode === 'ttc' && hero.phase === 'luteal' ? 'today.lunaSays.ttcLuteal' : `today.lunaSays.${hero.phase}`)
          : t('today.lunaSays.start');
  const done = mode === 'cycle' || mode === 'ttc' ? completedCycle(periods.data ?? [], recentLogs.data ?? [], today) : null;

  const toggleQuick = (id: string) => {
    const l = todayLog.data;
    saveLog.mutate({
      date: todayIso,
      flow: l?.flow ?? null,
      entries: toggleEntry(entries, id),
      note: l?.note ?? null,
      bbt: l?.bbt ?? null,
      weight: l?.weight ?? null,
      water: l?.water ?? null,
      intermenstrual: l?.intermenstrual ?? false,
    });
  };

  const markPeriodToday = () =>
    savePeriods.mutate({ from: todayIso, to: todayIso, periods: [{ start: todayIso, end: todayIso }] });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AppHeader />
      <Coachmark />

      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.body}>
        {/* Story şeridi — yalnızca yayınlanmış içerik varsa */}
        {stories.data && stories.data.length > 0 && (
          <TourTarget id="stories">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.storyBand} contentContainerStyle={styles.stories}>
            {/* LB1: şeridin başında sabit "Tümü" → makale kütüphanesi */}
            <Pressable accessibilityRole="button" style={styles.story} onPress={() => router.push('/articles')}>
              <View style={[styles.storyRing, styles.storyRingRead]}>
                <View style={[styles.storyInner, { backgroundColor: palette.ink100 }]}>
                  <Text style={styles.storyEmoji}>📚</Text>
                </View>
              </View>
              <Text style={styles.storyLabel}>{t('today.storyAll')}</Text>
            </Pressable>
            {groupStories(
              // Gebelikte "Doğuma hazırlık" hikâyeleri 3. trimesterde (28+) öne çıkar; ilk haftalarda erken.
              stories.data.filter((st) => st.topic !== 'birthPrep' || hero.kind !== 'pregnancy' || hero.week >= 28),
              views.data ?? new Set(),
            ).map((g) => {
              const meta = storyTopicMeta(g.topic, mode);
              return (
                <Pressable
                  key={g.topic}
                  accessibilityRole="button"
                  accessibilityState={{ selected: !g.unread }} aria-selected={!g.unread}
                  style={styles.story}
                  onPress={() => router.push({ pathname: '/story/[id]', params: { id: g.firstUnread.id } })}
                >
                  <LinearGradient
                    colors={g.unread ? ['#F0506B', '#7C3AED'] : ['#D9DCE3', '#D9DCE3']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.storyRing}
                  >
                    <View style={styles.storyGap}>
                      <View style={[styles.storyInner, { backgroundColor: meta?.bg ?? palette.violet50 }]}>
                        <Text style={styles.storyEmoji}>{meta?.emoji ?? '📖'}</Text>
                      </View>
                    </View>
                  </LinearGradient>
                  <Text style={[styles.storyLabel, !g.unread && styles.storyLabelRead]} numberOfLines={2} textBreakStrategy="simple" lineBreakStrategyIOS="standard">
                    {t(`today.story.${meta?.id ?? g.topic}`, { defaultValue: g.stories[0].title })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          </TourTarget>
        )}

        {/* B-30: önce tek ana kart (bugünün durumu) + tek kayıt eylemi; ikincil kartlar altta. */}
        {mode === 'pregnancy' ? (
          <PregnancyHome lmp={profile.data?.pregnancy_lmp ?? null} lunaSays={lunaLine} section="hero" />
        ) : mode === 'perimenopause' ? (
          <PeriHome lastPeriodStart={[...(periods.data ?? [])].map((p) => p.start).sort().pop() ?? null} periRange={profile.data?.peri_last_period ?? null} lunaSays={lunaLine} />
        ) : (
          <HeroCard
            hero={hero}
            fmt={fmt}
            onMarkPeriod={markPeriodToday}
            marking={savePeriods.isPending}
            onTest={() => setTestOpen(true)}
            showChance={modeConfig(mode).fertilityChance && showFertilityChance(profile.data)}
            youngNote={youngCycleNote(profile.data?.birth_year, cycleStats(periods.data ?? []).cycleLengths.length)}
            lunaSays={lunaLine}
            luna={<MyLuna look={hero.kind === 'pregnancy' ? 'pregnancy' : 'phase' in hero && hero.phase ? (hero.phase === 'menstrual' ? 'period' : hero.phase) : 'plain'} />}
          />
        )}
        <PregnancyTestSheet
          visible={testOpen}
          onClose={() => setTestOpen(false)}
          date={todayIso}
          lastPeriodStart={[...(periods.data ?? [])].map((p) => p.start).sort().pop() ?? null}
        />
        {hero.kind === 'countdown' && hero.range && (
          <Text style={styles.rangeWhy}>ℹ️ {t(settings.regularity === 'pcos' ? 'today.rangeWhyPcos' : 'today.rangeWhy')}</Text>
        )}

        {/* Bugün nasıl hissediyorsun (perimenopozda hızlı kayıt PeriHome'da) */}
        {mode !== 'perimenopause' && (
        <TourTarget id="log">
        <View style={styles.feel}>
          <View style={styles.feelHead}>
            <View style={styles.dot} />
            <Text style={styles.feelTitle}>{t('today.feel')}</Text>
            <Text style={styles.feelDate}>{fmt(todayIso)}</Text>
          </View>
          <View style={styles.feelRow}>
            {QUICK_ITEMS[mode].map((q) => {
              const on = Boolean(entries[q.id]);
              return (
                <Pressable
                  key={q.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }} aria-checked={on}
                  onPress={() => (q.openLog ? router.push({ pathname: '/log/[date]', params: { date: todayIso } }) : toggleQuick(q.id))}
                  style={[styles.feelTile, on && styles.feelTileOn]}
                  testID={`quick-${q.id}`}
                >
                  <Text style={styles.feelEmoji}>{q.emoji}</Text>
                  <Text style={[styles.feelLabel, on && styles.feelLabelOn]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85}>
                    {t(q.label ?? `log.item.${q.id}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Button label={Object.keys(entries).length ? t('today.logEdit', { count: Object.keys(entries).length }) : t('today.logCta')} onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })} />
        </View>
        </TourTarget>
        )}

        {mode === 'pregnancy' && <PregnancyHome lmp={profile.data?.pregnancy_lmp ?? null} section="tools" />}

        {/* Bildirimler kapalıysa: tek dokunuşla aç (izin ister). */}
        {profile.data && !profile.data.notif_enabled && (
          <Pressable
            accessibilityRole="button"
            onPress={async () => {
              const res = await Notifications.requestPermissionsAsync().catch(() => ({ granted: false }));
              if (res.granted) updateProfile.mutate({ notif_enabled: true });
              else router.push('/settings/notifications');
            }}
            style={styles.notifCard}
          >
            <Text style={styles.wardrobeAvatar}>🔔</Text>
            <View style={styles.flex}>
              <Text style={styles.wardrobeTitle}>{t('today.notifOff.title')}</Text>
              <Text style={styles.wardrobeSub}>{t('today.notifOff.sub')}</Text>
            </View>
            <Text style={styles.wardrobeCta}>{t('today.notifOff.cta')}</Text>
          </Pressable>
        )}





        {/* Madde 10 (3): moda özel tek içgörü alanı — "döngün tamamlandı" + Luna içgörüsü tek karuselde */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={width - 30 + 10} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 15, gap: 10 }}>
        {done && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/cycle-summary')} style={[styles.doneCard, { width: width - 30, marginHorizontal: 0 }]}>
            <Text style={{ fontSize: 22 }}>🎉</Text>
            <View style={styles.flex}>
              <Text style={styles.doneTitle}>
                {t('cycleSummary.cardTitle', { month: new Date(done.start + 'T12:00:00').toLocaleDateString(locale, { month: 'long' }) })}
              </Text>
              <Text style={styles.doneSub}>
                {t(done.variable ? 'cycleSummary.cardVariable' : done.allNormal ? 'cycleSummary.cardNormal' : 'cycleSummary.cardCheck', { n: done.cycleDays })}
              </Text>
            </View>
            <Text style={styles.doneCta}>{t('cycleSummary.see')} ›</Text>
          </Pressable>
        )}
          <View style={{ width: width - 30 }}>
            <InsightCard insights={insights} pro={pro} />
          </View>
        </ScrollView>

        {/* Doktora / Ebeye danış (E5) */}
        {features.expert && (
        <Pressable accessibilityRole="button" onPress={() => router.push('/expert')} style={styles.doctor}>
          <View style={styles.doctorTile}>
            <Feather name="user" size={20} color={palette.white} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.doctorTitle}>{t('today.doctorTitle')}</Text>
            {features.expertDocs && <Text style={styles.doctorSub}>{t('today.doctorSub')}</Text>}
          </View>
          <Text style={styles.doctorBtn}>{t('today.doctorCta')}</Text>
        </Pressable>
        )}

        {features.partner && pSum && partner.data && (
          <Pressable accessibilityRole="button" style={styles.partner} onPress={() => router.push('/partner')}>
            <Text style={styles.partnerTitle}>💞 {partner.data.name ?? t('partner.yourPartner')}</Text>
            <Text style={styles.partnerText}>
              {pSum.kind === 'pregnancy'
                ? t('partner.pregnancyWeek', { n: pSum.week })
                : pSum.inPeriod
                  ? t('partner.inPeriod')
                  : pSum.daysToPeriod != null
                    ? t(pSum.range ? 'partner.daysToPeriodRange' : 'partner.daysToPeriod', { count: pSum.daysToPeriod })
                    : ''}
            </Text>
          </Pressable>
        )}


        {/* Madde 10 (4): kısayollar */}
        <View style={styles.tools}>
          {mode === 'pregnancy' && <ToolLink emoji="🤰" label={t('pregHome.allTools')} to="/tools/pregnancy" />}
          {mode === 'perimenopause' && <ToolLink emoji="🔥" label={t('tools.peri.title')} to="/tools/peri" />}
          {mode !== 'pregnancy' && <ToolLink emoji="📊" label={t(mode === 'perimenopause' ? 'report.titlePeri' : 'report.title')} to="/report" />}
          <ToolLink emoji="📚" label={t('articles.title')} to="/articles" />
          <ToolLink emoji="🌙" label={t('today.luna')} to="/luna" />
        </View>

        {/* Madde 10 (5): oyunlaştırma — seri + dolap tek kompakt satır */}
        <Pressable accessibilityRole="button" onPress={() => router.push(streakGoal ? { pathname: '/avatar', params: { focus: streakGoal.item } } : '/avatar')} style={styles.gamRow}>
          <LunaDressed items={parseAvatar(profile.data?.avatar).items} size={30} bg={palette.violet50} />
          <Text style={styles.gamText} numberOfLines={2}>
            {streakDays > 0 && streakGoal
              ? `🔥 ${t('today.streak.days', { count: streakDays })} · ${t(loggedToday ? 'today.streak.nextTomorrow' : 'today.streak.nextToday', { count: streakGoal.days - streakDays, item: t(`avatar.items.${streakGoal.item}`) })}`
              : t('today.wardrobe.title')}
          </Text>
          <Text style={styles.wardrobeCta}>{t('today.wardrobe.cta')}</Text>
        </Pressable>

        {/* Madde 10 (6): sponsorlu en sonda */}
        <AdSlot placement="today" />

        {isAnonymous(session) && (
          <View style={styles.guest}>
            <Text style={styles.guestText}>{t('today.guest')}</Text>
            <Button label={t('today.createAccount')} kind="soft" onPress={() => router.push({ pathname: '/auth', params: { mode: 'signup' } })} />
          </View>
        )}
        <Text style={styles.disclaimer}>{t('today.disclaimer')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function ToolLink({ emoji, label, to }: { emoji: string; label: string; to: '/tools/pregnancy' | '/tools/peri' | '/report' | '/articles' | '/luna' }) {
  return (
    <Pressable accessibilityRole="button" style={styles.tool} onPress={() => router.push(to)}>
      <Text style={styles.toolEmoji}>{emoji}</Text>
      <Text style={styles.toolLabel} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const CHANCE_BG = { low: 'rgba(255,255,255,0.22)', medium: '#F6B04A', high: '#2FBF7A' } as const;

function HeroCard({ hero, fmt, onMarkPeriod, marking, onTest, luna, lunaSays, showChance = true, youngNote = false }: { hero: Hero; fmt: (iso: string) => string; onMarkPeriod: () => void; marking: boolean; onTest: () => void; luna?: ReactNode; lunaSays?: string | null; showChance?: boolean; youngNote?: boolean }) {
  const { t } = useTranslation();
  let chip: string | null = null;
  let big: string;
  let sub: string | null = null;
  let progress: number | null = null;
  let right: string | null = null;
  let markable = false;

  switch (hero.kind) {
    case 'countdown':
      chip = t('today.phaseDay', { phase: t(`day.phase.${hero.phase}`), n: hero.cycleDay });
      big = hero.daysLeft === 0 ? t('today.today0') : t('today.daysLeft', { count: hero.daysLeft });
      sub = hero.range ? t('today.expectedRange', { from: fmt(hero.range[0]), to: fmt(hero.range[1]) }) : t('today.expected', { date: fmt(hero.nextPeriod) });
      progress = hero.progress;
      right = showChance ? t('today.fertility', { level: t(`today.fertilityLevel.${hero.fertility}`) }) : null;
      if (youngNote) sub = `${sub}\n${t('today.youngNote')}`;
      break;
    case 'period':
      chip = t('today.phaseDay', { phase: t(`day.phase.${hero.phase}`), n: hero.cycleDay });
      big = t('today.periodDay', { n: hero.periodDay });
      sub = hero.nextPeriod ? t('today.periodSub', { date: fmt(hero.nextPeriod) }) : null;
      progress = hero.progress;
      break;
    case 'late':
      big = t('today.late', { count: hero.daysLate });
      sub = t('today.lateSub');
      markable = true;
      break;
    case 'pregnancy':
      big = t('today.pregWeek', { week: hero.week, day: hero.day });
      sub = t('today.pregDue', { date: fmt(hero.dueDate), n: hero.daysToDue });
      progress = Math.min(100, Math.round(((hero.week * 7 + hero.day) / 280) * 100));
      break;
    case 'ttc':
      chip = t('today.phaseDay', { phase: t(`day.phase.${hero.phase}`), n: hero.cycleDay });
      big = hero.inWindow
        ? hero.peak
          ? t('today.ttc.peak', { when: t(`today.ttc.${hero.peak}`) })
          : t('today.ttc.inWindow')
        : t('today.ttc.toWindow', { count: hero.daysToFertile });
      sub = t('today.ttc.ovulation', { date: fmt(hero.ovulation) });
      progress = hero.progress;
      break;
    case 'perimenopause':
      big = hero.daysSince == null ? t('today.periNone') : t('today.periSince', { n: hero.daysSince });
      sub = t('today.periSub');
      markable = true;
      break;
    case 'noData':
      big = t('today.noData');
      sub = t('today.noDataSub');
      markable = true;
      break;
  }

  return (
    <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero} testID={`hero-${hero.kind}`}>
      <View style={styles.heroTop}>
        <View style={styles.flex}>
          {chip && (
            <View style={styles.heroChip}>
              <Text style={styles.heroChipText}>{chip}</Text>
            </View>
          )}
          <Text style={styles.heroBig} accessibilityRole="header">
            {big}
          </Text>
          {sub && <Text style={styles.heroSub}>{sub}</Text>}
          {hero.kind === 'ttc' && showChance && (
            <View style={[styles.chance, { backgroundColor: CHANCE_BG[hero.fertility] }]} accessibilityRole="text">
              <Text style={styles.chanceText}>{t('today.ttc.chance', { level: t(`today.fertilityLevel.${hero.fertility}`) })}</Text>
            </View>
          )}
          {hero.kind === 'ttc' && <Text style={styles.fertNote}>⚕️ {t('today.fertilityNote')}</Text>}
          {lunaSays && (
            <Pressable accessibilityRole="button" accessibilityHint={t('today.lunaAsk')} onPress={() => router.push('/luna')} hitSlop={6}>
              <Text style={styles.heroLuna} numberOfLines={2}>🌙 {lunaSays} <Text style={styles.heroLunaCta}>{t('today.lunaAsk')} ›</Text></Text>
            </Pressable>
          )}
        </View>
        {luna ?? (
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeEmoji}>🌺</Text>
          </View>
        )}
      </View>
      {progress != null && (
        <View style={styles.progressWrap}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressText}>{t('today.progress', { n: progress })}</Text>
            {right && <Text style={styles.progressText}>{right}</Text>}
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progress}%` }]} />
          </View>
          {right && <Text style={styles.fertNote}>⚕️ {t('today.fertilityNote')}</Text>}
        </View>
      )}
      {hero.kind === 'late' && (
        <>
        <Pressable accessibilityRole="button" onPress={onTest} style={styles.testLink}>
          <Text style={styles.testLinkText}>🧪 {t('insight.test.cta')} →</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/start-pregnancy')} style={styles.testLink}>
          <Text style={styles.testLinkText}>🤰 {t('today.startPregnancyLink')} →</Text>
        </Pressable>
        </>
      )}
      <View style={styles.heroActions}>
        {markable ? (
          <Pressable accessibilityRole="button" onPress={onMarkPeriod} disabled={marking} style={[styles.heroBtn, styles.heroBtnLight]}>
            <Text style={styles.heroBtnLightText}>{t('today.markPeriod')}</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/calendar')} style={[styles.heroBtn, styles.heroBtnGlass]}>
            <Feather name="trending-up" size={13} color={palette.white} />
            <Text style={styles.heroBtnGlassText}>{t('today.toCalendar')}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/relief')} style={[styles.heroBtn, styles.heroBtnLight]}>
          <MaterialCommunityIcons name="spa-outline" size={14} color={palette.rose700} />
          <Text style={styles.heroBtnLightText}>{t('today.toRelief')}</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gamRow: { marginHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF7E6', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 },
  gamText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: palette.ink800 },
  doctor: { marginHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#E8FAF1', borderRadius: 18, padding: 15, borderWidth: 1, borderColor: '#CDEFE0' },
  doctorTile: { width: 41, height: 41, borderRadius: 12, backgroundColor: '#10AE71', alignItems: 'center', justifyContent: 'center' },
  doctorTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  doctorSub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', marginTop: 2 },
  doctorBtn: { fontFamily: fonts.extrabold, fontSize: 12.5, color: palette.white, backgroundColor: '#0E8F63', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, overflow: 'hidden' },
  doneCard: { marginHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.violet50, borderRadius: 16, padding: 12 },
  doneTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  doneSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
  doneCta: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600 },
  streakBand: { marginHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF3D6', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  streakText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink800 },
  streakCount: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#C8901A' },
  wardrobeCard: { marginHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.violet50, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  wardrobeAvatar: { fontSize: 26 },
  notifCard: { marginHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF4DE', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  wardrobeTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.ink800 },
  wardrobeSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink700 },
  wardrobeCta: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600 },
  testLink: { marginTop: 8, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 12, paddingVertical: 9, minHeight: 36, justifyContent: 'center', borderRadius: 12 },
  testLinkText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.white },
  rangeWhy: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink500, paddingHorizontal: 6 },
  partner: { marginHorizontal: 15, backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 4, ...shadow },
  partnerTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  partnerText: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.ink600 },
  tools: { marginHorizontal: 15, flexDirection: 'row', gap: 8 },
  tool: { flex: 1, backgroundColor: palette.white, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 4, ...shadow },
  toolEmoji: { fontSize: 20 },
  toolLabel: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink700, textAlign: 'center' },
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand, padding: 24 },
  flex: { flex: 1 },
  header: { backgroundColor: palette.white, paddingHorizontal: 15, paddingTop: 8, paddingBottom: 10, gap: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F3' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.white },
  appTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  appAccent: { color: palette.rose500 },
  appSub: { fontFamily: fonts.medium, fontSize: 12.5, color: '#9AA0B2' },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F2F3F7', alignItems: 'center', justifyContent: 'center' },
  wand: { backgroundColor: palette.violet50 },
  proPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFF1C7', borderRadius: 18, paddingHorizontal: 10, height: 36 },
  proText: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7C4A03' },
  segment: { flexDirection: 'row', backgroundColor: palette.ink150, borderRadius: 16, padding: 3 },
  segItem: { flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: palette.white, ...shadow },
  segText: { fontFamily: fonts.bold, fontSize: 13.5, color: '#6B7286' },
  segTextActive: { color: palette.ink800 },
  body: { paddingBottom: 30, gap: 12 },
  stories: { paddingHorizontal: 15, paddingVertical: 10, gap: 12 },
  storyBand: { backgroundColor: palette.white, flexGrow: 0 },
  story: { alignItems: 'center', gap: 5, width: 66 },
  storyRing: { width: 62, height: 62, borderRadius: 31, padding: 2 },
  storyRingRead: { backgroundColor: '#D9DCE3' },
  storyGap: { flex: 1, borderRadius: 29, backgroundColor: palette.white, padding: 3 },
  storyInner: { flex: 1, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  storyEmoji: { fontSize: 24 },
  storyLabel: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink800, textAlign: 'center' },
  storyLabelRead: { color: palette.ink500, fontFamily: fonts.semibold },
  hero: { marginHorizontal: 15, borderRadius: 24, padding: 18, gap: 14, backgroundColor: brandGradient[0], ...shadow },
  heroTop: { flexDirection: 'row', gap: 10 },
  heroChip: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 8 },
  heroChipText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.white },
  heroBig: { fontFamily: fonts.extrabold, fontSize: 28, color: palette.white },
  chance: { alignSelf: 'flex-start', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, marginTop: 8 },
  chanceText: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.white },
  heroSub: { fontFamily: fonts.medium, fontSize: 13.5, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  heroBadge: { width: 52, height: 52, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroBadgeEmoji: { fontSize: 24 },
  heroLunaCta: { fontFamily: fonts.extrabold, textDecorationLine: 'underline' },
  heroLuna: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: palette.white, marginTop: 8, opacity: 0.95 },
  progressWrap: { gap: 6 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressText: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.92)' },
  errText: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink600, textAlign: 'center', marginBottom: 12 },
  fertNote: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.85)', marginTop: 6 },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)' },
  fill: { height: 7, borderRadius: 4, backgroundColor: palette.white },
  heroActions: { flexDirection: 'row', gap: 10 },
  heroBtn: { flex: 1, height: 44, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  heroBtnGlass: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  heroBtnGlassText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.white },
  heroBtnLight: { backgroundColor: palette.white },
  heroBtnLightText: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.rose700 },
  feel: { marginHorizontal: 15, backgroundColor: palette.white, borderRadius: 20, padding: 14, gap: 12, ...shadow },
  feelHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#F4A12B' },
  feelTitle: { flex: 1, fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  feelDate: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  feelRow: { flexDirection: 'row', gap: 8 },
  feelTile: { flex: 1, backgroundColor: '#F6F7FA', borderRadius: 14, paddingVertical: 12, alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: 'transparent' },
  feelTileOn: { backgroundColor: palette.rose100, borderColor: palette.rose500 },
  feelEmoji: { fontSize: 20 },
  feelLabel: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink800 },
  feelLabelOn: { color: palette.rose700, fontFamily: fonts.extrabold },
  fullLog: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.rose700, textAlign: 'right', paddingVertical: 12 },
  guest: { marginHorizontal: 15, backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 10 },
  guestText: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
  disclaimer: { marginHorizontal: 15, fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
});

