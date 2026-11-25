import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Luna } from '@/components/fc/Luna';
import { ScreenHeader } from '@/components/ScreenHeader';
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
  const earned = new Set((badges.data ?? []).map((b) => b.badge));
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('rewards.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.hero}>
          <Luna size={56} />
          <Text style={styles.streak}>{t('rewards.streak', { n: check.data?.streak ?? 0 })}</Text>
          <Text style={styles.sub}>{t('rewards.sub', { n: check.data?.days ?? 0 })}</Text>
        </View>
        <View style={styles.grid}>
          {BADGES.map((b) => {
            const on = earned.has(b.id);
            return (
              <View key={b.id} style={[styles.badge, !on && styles.locked]} accessibilityLabel={`${t(`rewards.badge.${b.id}`)}${on ? '' : `, ${t('rewards.locked')}`}`}>
                <Text style={styles.emoji}>{on ? b.emoji : '🔒'}</Text>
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
  sub: { fontFamily: fonts.medium, fontSize: 12, color: palette.ink500 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '31%', flexGrow: 1, backgroundColor: palette.white, borderRadius: 16, padding: 12, alignItems: 'center', gap: 4 },
  locked: { opacity: 0.5 },
  emoji: { fontSize: 30 },
  name: { fontFamily: fonts.extrabold, fontSize: 11.5, color: palette.ink800, textAlign: 'center' },
  how: { fontFamily: fonts.medium, fontSize: 9.5, color: palette.ink500, textAlign: 'center' },
});
