import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Luna } from '@/components/fc/Luna';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useLogs } from '@/features/cycle/api';
import { streak as streakOf } from '@/features/insights/model';
import { addDays, toISODate } from '@/features/onboarding/model';
import { BADGES, useBadges, useCheckBadges } from '@/features/rewards/api';
import { fonts, palette } from '@/theme/tokens';

/** LW0–LW5 Luna ödülleri. */
export default function Rewards() {
  const { t } = useTranslation();
  const badges = useBadges();
  const check = useCheckBadges();
  const { mutate } = check;
  useEffect(() => {
    mutate();
  }, [mutate]);
  // Seri ana sayfadakiyle aynı yerel hesap (cihazın "bugün"ü); sunucu yalnızca rozetleri verir.
  const today = useMemo(() => new Date(), []);
  const logs = useLogs(toISODate(addDays(today, -140)), toISODate(today));
  const streakDays = streakOf(logs.data ?? [], today) || streakOf(logs.data ?? [], addDays(today, -1));
  const earned = new Set((badges.data ?? []).map((b) => b.badge));
  const sorted = [...BADGES].sort((a, b) => Number(earned.has(b.id)) - Number(earned.has(a.id)));
  const next = BADGES.find((b) => !earned.has(b.id));
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('rewards.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.hero}>
          <Luna size={56} />
          <Text style={styles.streak}>{streakDays > 0 ? t('rewards.streak', { n: streakDays }) : t('rewards.streakZero')}</Text>
          <Text style={styles.sub}>{t('rewards.sub', { n: check.data?.days ?? 0 })}</Text>
        </View>
        {/* B-32: kilitli duvar yerine "sıradaki hedef" — ulaşılabilir tek adım öne çıkar. */}
        {next && (
          <View style={styles.next}>
            <Text style={styles.nextKicker}>{t('rewards.nextTitle')}</Text>
            <View style={styles.nextRow}>
              <Text style={styles.nextEmoji}>{next.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{t(`rewards.badge.${next.id}`)}</Text>
                <Text style={styles.nextHow}>{t(`rewards.how.${next.id}`)}</Text>
              </View>
            </View>
          </View>
        )}
        <View style={styles.grid}>
          {sorted.map((b) => {
            const on = earned.has(b.id);
            return (
              <View key={b.id} style={[styles.badge, !on && styles.locked]} accessibilityLabel={`${t(`rewards.badge.${b.id}`)}${on ? '' : `, ${t('rewards.locked')}`}`}>
                <Text style={[styles.emoji, !on && styles.emojiLocked]}>{b.emoji}</Text>
                <Text style={styles.name}>{t(`rewards.badge.${b.id}`)}</Text>
                <Text style={styles.how}>{t(`rewards.how.${b.id}`)}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 14 },
  hero: { backgroundColor: palette.white, borderRadius: 20, padding: 18, alignItems: 'center', gap: 6 },
  streak: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink600, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '31%', flexGrow: 1, backgroundColor: palette.white, borderRadius: 16, padding: 12, alignItems: 'center', gap: 4 },
  locked: { opacity: 0.75 },
  emojiLocked: { opacity: 0.35 },
  next: { backgroundColor: palette.rose100, borderRadius: 18, padding: 14, gap: 8 },
  nextKicker: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.rose700, letterSpacing: 0.5 },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nextEmoji: { fontSize: 36 },
  nextHow: { fontFamily: fonts.semibold, fontSize: 14, color: palette.ink700 },
  emoji: { fontSize: 30 },
  name: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800, textAlign: 'center' },
  how: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600, textAlign: 'center' },
});
