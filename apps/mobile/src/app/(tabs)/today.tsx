import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/OfflineBanner';

import { Button } from '@/components/fc/Button';
import { groupStories, useStories, useStoryViews } from '@/features/content/api';
import { AdSlot } from '@/features/ads/AdSlot';
import { useLog, useLogs, usePeriods, useProfile, useSaveLog, useSavePeriods } from '@/features/cycle/api';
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
import { heroFor, QUICK_ITEMS, STORY_TOPICS, type Hero } from '@/features/today/model';
import { isAnonymous } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';
import { fonts, palette } from '@/theme/tokens';

/** Bugün (Figma S1 · 124:1250). */
export default function Today() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const { session } = useAuth();
  const today = useMemo(() => new Date(), []);
  const todayIso = toISODate(today);

  const profile = useProfile();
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

  if (profile.isLoading || periods.isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.violet600} />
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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{profile.data?.avatar ? parseAvatar(profile.data.avatar).base : (name?.[0] ?? 'F').toLocaleUpperCase(locale)}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.appTitle}>
              {t('today.appTitle')}
              <Text style={styles.appAccent}>{t('today.appAccent')}</Text>
            </Text>
            <Text style={styles.appSub}>{t(mode === 'pregnancy' ? 'pregHome.appSub' : mode === 'perimenopause' ? 'periHome.appSub' : 'today.appSub')}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('today.notifications')} style={styles.iconBtn} onPress={() => router.push('/(tabs)/profile')}>
            <Feather name="bell" size={14} color={palette.ink800} />
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.proPill} onPress={() => router.push({ pathname: '/paywall', params: { trigger: 'profile' } })}>
            <MaterialCommunityIcons name="crown" size={13} color="#C8901A" />
            <Text style={styles.proText}>{pro ? '✓ ' : ''}{t('today.pro')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('today.luna')} style={[styles.iconBtn, styles.wand]} onPress={() => router.push('/luna')}>
            <MaterialCommunityIcons name="magic-staff" size={15} color={palette.violet600} />
          </Pressable>
        </View>
        <View style={styles.segment} accessibilityRole="tablist">
          <View style={[styles.segItem, mode !== 'pregnancy' && styles.segActive]}>
            <Text style={[styles.segText, mode !== 'pregnancy' && styles.segTextActive]}>
              {mode === 'perimenopause' ? t('today.modePeri') : t('today.modeCycle')}
            </Text>
          </View>
          <View style={[styles.segItem, mode === 'pregnancy' && styles.segActive]}>
            <Text style={[styles.segText, mode === 'pregnancy' && styles.segTextActive]}>🤰 {t('today.modePregnancy')}</Text>
          </View>
        </View>
      </View>

      <OfflineBanner />
      <ScrollView contentContainerStyle={styles.body}>
        {/* Story şeridi — yalnızca yayınlanmış içerik varsa */}
        {stories.data && stories.data.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
            {/* LB1: şeridin başında sabit "Tümü" → makale kütüphanesi */}
            <Pressable accessibilityRole="button" style={styles.story} onPress={() => router.push('/articles')}>
              <View style={[styles.storyRing, styles.storyRingRead]}>
                <View style={[styles.storyInner, { backgroundColor: palette.ink100 }]}>
                  <Text style={styles.storyEmoji}>📚</Text>
                </View>
              </View>
              <Text style={styles.storyLabel}>{t('today.storyAll')}</Text>
            </Pressable>
            {groupStories(stories.data, views.data ?? new Set()).map((g) => {
              const meta = STORY_TOPICS.find((x) => x.id === g.topic);
              return (
                <Pressable
                  key={g.topic}
                  accessibilityRole="button"
                  accessibilityState={{ selected: !g.unread }}
                  style={styles.story}
                  onPress={() => router.push({ pathname: '/story/[id]', params: { id: g.firstUnread.id } })}
                >
                  <View style={[styles.storyRing, !g.unread && styles.storyRingRead]}>
                    <View style={[styles.storyInner, { backgroundColor: meta?.bg ?? palette.violet50 }]}>
                      <Text style={styles.storyEmoji}>{meta?.emoji ?? '📖'}</Text>
                    </View>
                  </View>
                  <Text style={[styles.storyLabel, !g.unread && styles.storyLabelRead]}>
                    {t(`today.story.${g.topic}`, { defaultValue: g.stories[0].title })}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* D2 döngün tamamlandı */}
        {done && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/cycle-summary')} style={styles.doneCard}>
            <Text style={{ fontSize: 22 }}>🎉</Text>
            <View style={styles.flex}>
              <Text style={styles.doneTitle}>
                {t('cycleSummary.cardTitle', { month: new Date(done.start + 'T12:00:00').toLocaleDateString(locale, { month: 'long' }) })}
              </Text>
              <Text style={styles.doneSub}>
                {t(done.allNormal ? 'cycleSummary.cardNormal' : 'cycleSummary.cardCheck', { n: done.cycleDays })}
              </Text>
            </View>
            <Text style={styles.doneCta}>{t('cycleSummary.see')} ›</Text>
          </Pressable>
        )}

        {/* LW1 seri bandı */}
        {streakDays > 0 && streakGoal && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/rewards')} style={styles.streakBand}>
            <Text style={styles.streakText}>
              🔥 {t('today.streak.days', { count: streakDays })} ·{' '}
              {t(loggedToday ? 'today.streak.nextTomorrow' : 'today.streak.nextToday', {
                count: streakGoal.days - streakDays,
                item: t(`avatar.items.${streakGoal.item}`),
              })}
            </Text>
            <Text style={styles.streakCount}>{streakDays}/{streakGoal.days}</Text>
          </Pressable>
        )}

        {mode === 'pregnancy' ? (
          <PregnancyHome lmp={profile.data?.pregnancy_lmp ?? null} />
        ) : mode === 'perimenopause' ? (
          <PeriHome lastPeriodStart={[...(periods.data ?? [])].map((p) => p.start).sort().pop() ?? null} />
        ) : (
          <HeroCard hero={hero} fmt={fmt} onMarkPeriod={markPeriodToday} marking={savePeriods.isPending} onTest={() => setTestOpen(true)} />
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
                  accessibilityState={{ checked: on }}
                  onPress={() => toggleQuick(q.id)}
                  style={[styles.feelTile, on && styles.feelTileOn]}
                  testID={`quick-${q.id}`}
                >
                  <Text style={styles.feelEmoji}>{q.emoji}</Text>
                  <Text style={[styles.feelLabel, on && styles.feelLabelOn]} numberOfLines={1}>
                    {t(`log.item.${q.id}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/log/[date]', params: { date: todayIso } })}>
            <Text style={styles.fullLog}>{t('today.fullLog')} ›</Text>
          </Pressable>
        </View>
        )}

        <InsightCard insights={insights} pro={pro} />

        {/* Doktora / Ebeye danış (E5) */}
        <Pressable accessibilityRole="button" onPress={() => router.push('/expert')} style={styles.doctor}>
          <Text style={{ fontSize: 22 }}>🩺</Text>
          <View style={styles.flex}>
            <Text style={styles.doctorTitle}>{t('today.doctorTitle')}</Text>
            <Text style={styles.doctorSub}>{t('today.doctorSub')}</Text>
          </View>
          <Text style={styles.doctorBtn}>{t('today.doctorCta')}</Text>
        </Pressable>

        {pSum && partner.data && (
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

        <View style={styles.tools}>
          {mode === 'pregnancy' && <ToolLink emoji="🤰" label={t('pregHome.allTools')} to="/tools/pregnancy" />}
          {mode === 'perimenopause' && <ToolLink emoji="🔥" label={t('tools.peri.title')} to="/tools/peri" />}
          {mode !== 'pregnancy' && <ToolLink emoji="📊" label={t('report.title')} to="/report" />}
          <ToolLink emoji="📚" label={t('articles.title')} to="/articles" />
          <ToolLink emoji="🌙" label={t('today.luna')} to="/luna" />
        </View>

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

function HeroCard({ hero, fmt, onMarkPeriod, marking, onTest }: { hero: Hero; fmt: (iso: string) => string; onMarkPeriod: () => void; marking: boolean; onTest: () => void }) {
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
      right = t('today.fertility', { level: t(`today.fertilityLevel.${hero.fertility}`) });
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
    <View style={styles.hero} testID={`hero-${hero.kind}`}>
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
        </View>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeEmoji}>🌺</Text>
        </View>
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
        </View>
      )}
      {hero.kind === 'late' && (
        <Pressable accessibilityRole="button" onPress={onTest} style={styles.testLink}>
          <Text style={styles.testLinkText}>🧪 {t('insight.test.cta')} →</Text>
        </Pressable>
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
    </View>
  );
}

const styles = StyleSheet.create({
  doctor: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.white, borderRadius: 16, padding: 12, borderWidth: 1, borderColor: palette.line },
  doctorTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  doctorSub: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink500 },
  doctorBtn: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.white, backgroundColor: palette.violet600, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 12, overflow: 'hidden' },
  doneCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: palette.violet50, borderRadius: 16, padding: 12 },
  doneTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  doneSub: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink600 },
  doneCta: { fontFamily: fonts.bold, fontSize: 12, color: palette.violet600 },
  streakBand: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF3D6', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  streakText: { flex: 1, fontFamily: fonts.semibold, fontSize: 12, color: palette.ink800 },
  streakCount: { fontFamily: fonts.extrabold, fontSize: 12, color: '#C8901A' },
  testLink: { marginTop: 8, alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  testLinkText: { fontFamily: fonts.bold, fontSize: 12, color: palette.white },
  rangeWhy: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16, color: palette.ink500, paddingHorizontal: 6 },
  partner: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 4, ...shadow },
  partnerTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  partnerText: { fontFamily: fonts.medium, fontSize: 12, color: palette.ink600 },
  tools: { flexDirection: 'row', gap: 8 },
  tool: { flex: 1, backgroundColor: palette.white, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center', gap: 4, ...shadow },
  toolEmoji: { fontSize: 20 },
  toolLabel: { fontFamily: fonts.bold, fontSize: 10, color: palette.ink700, textAlign: 'center' },
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand },
  flex: { flex: 1 },
  header: { backgroundColor: palette.white, paddingHorizontal: 15, paddingTop: 8, paddingBottom: 10, gap: 12, borderBottomWidth: 1, borderBottomColor: '#F0F0F3' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.white },
  appTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  appAccent: { color: palette.rose500 },
  appSub: { fontFamily: fonts.medium, fontSize: 9.5, color: '#9AA0B2' },
  iconBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#F2F3F7', alignItems: 'center', justifyContent: 'center' },
  wand: { backgroundColor: palette.violet50 },
  proPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFF1C7', borderRadius: 13, paddingHorizontal: 10, height: 26 },
  proText: { fontFamily: fonts.extrabold, fontSize: 11, color: '#7C4A03' },
  segment: { flexDirection: 'row', backgroundColor: palette.ink150, borderRadius: 16, padding: 3 },
  segItem: { flex: 1, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: palette.white, ...shadow },
  segText: { fontFamily: fonts.bold, fontSize: 12, color: '#6B7286' },
  segTextActive: { color: palette.ink800 },
  body: { paddingBottom: 30, gap: 16 },
  stories: { paddingHorizontal: 15, paddingTop: 14, gap: 12 },
  story: { alignItems: 'center', gap: 6 },
  storyRing: { width: 62, height: 62, borderRadius: 31, borderWidth: 2.5, borderColor: palette.violet600, padding: 3 },
  storyRingRead: { borderColor: palette.ink200 },
  storyInner: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  storyEmoji: { fontSize: 24 },
  storyLabel: { fontFamily: fonts.bold, fontSize: 10, color: palette.ink800 },
  storyLabelRead: { color: palette.ink500, fontFamily: fonts.medium },
  hero: { marginHorizontal: 15, borderRadius: 24, padding: 18, gap: 14, backgroundColor: '#E2607A', ...shadow },
  heroTop: { flexDirection: 'row', gap: 10 },
  heroChip: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 8 },
  heroChipText: { fontFamily: fonts.bold, fontSize: 10.5, color: palette.white },
  heroBig: { fontFamily: fonts.extrabold, fontSize: 28, color: palette.white },
  heroSub: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.9)', marginTop: 2 },
  heroBadge: { width: 52, height: 52, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' },
  heroBadgeEmoji: { fontSize: 24 },
  progressWrap: { gap: 6 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressText: { fontFamily: fonts.medium, fontSize: 10, color: 'rgba(255,255,255,0.92)' },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.3)' },
  fill: { height: 7, borderRadius: 4, backgroundColor: palette.white },
  heroActions: { flexDirection: 'row', gap: 10 },
  heroBtn: { flex: 1, height: 40, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  heroBtnGlass: { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  heroBtnGlassText: { fontFamily: fonts.bold, fontSize: 12, color: palette.white },
  heroBtnLight: { backgroundColor: palette.white },
  heroBtnLightText: { fontFamily: fonts.bold, fontSize: 12, color: palette.rose700 },
  feel: { marginHorizontal: 15, backgroundColor: palette.white, borderRadius: 20, padding: 14, gap: 12, ...shadow },
  feelHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#F4A12B' },
  feelTitle: { flex: 1, fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  feelDate: { fontFamily: fonts.medium, fontSize: 10, color: palette.ink500 },
  feelRow: { flexDirection: 'row', gap: 8 },
  feelTile: { flex: 1, backgroundColor: '#F6F7FA', borderRadius: 14, paddingVertical: 12, alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: 'transparent' },
  feelTileOn: { backgroundColor: palette.rose100, borderColor: palette.rose500 },
  feelEmoji: { fontSize: 20 },
  feelLabel: { fontFamily: fonts.semibold, fontSize: 11, color: palette.ink800 },
  feelLabelOn: { color: palette.rose700, fontFamily: fonts.extrabold },
  fullLog: { fontFamily: fonts.bold, fontSize: 11, color: palette.rose500, textAlign: 'right' },
  guest: { marginHorizontal: 15, backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 10 },
  guestText: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink600 },
  disclaimer: { marginHorizontal: 15, fontFamily: fonts.medium, fontSize: 10, color: palette.ink500, textAlign: 'center' },
});

