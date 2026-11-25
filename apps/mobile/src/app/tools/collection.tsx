import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { collection } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';

/** FR3 meyve koleksiyonu: geçilen haftalar açık, sıradaki geri sayımla, sonrakiler "?". */
export default function Collection() {
  const { t } = useTranslation();
  const profile = useProfile();
  const lmp = profile.data?.pregnancy_lmp;
  const info = lmp ? pregnancyInfo(lmp, new Date()) : null;
  const items = collection(info?.week ?? 0, info?.day ?? 0);
  const opened = items.filter((i) => i.state === 'open').length;
  const next = items.find((i) => i.state === 'next');

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.collection.title')} right={<Text style={styles.count}>{opened} / {items.length}</Text>} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.intro}>{t('tools.collection.intro')}</Text>
        <View style={styles.grid}>
          {items.map((i) => (
            <Pressable
              key={i.week}
              accessibilityRole="button"
              disabled={i.state === 'locked'}
              accessibilityLabel={i.state === 'open' ? t(`tools.fruit.${i.fruit}`) : t('tools.collection.locked')}
              onPress={() => router.push({ pathname: '/tools/week/[n]', params: { n: String(i.week) } })}
              style={[styles.cell, i.state === 'next' && styles.cellNext, i.state === 'locked' && styles.cellLocked]}
            >
              <Text style={[styles.emoji, i.state !== 'open' && { opacity: i.state === 'next' ? 0.35 : 1 }]}>{i.state === 'locked' ? '?' : i.emoji}</Text>
              <Text style={styles.week}>{i.state === 'next' ? t('tools.collection.inDays', { n: i.daysLeft }) : t('tools.collection.week', { w: i.week })}</Text>
            </Pressable>
          ))}
        </View>
        {next && (
          <Text style={styles.next}>
            {t('tools.collection.next', { w: next.week, fruit: `${next.emoji} ${t(`tools.fruit.${next.fruit}`)}`, n: next.daysLeft })}
          </Text>
        )}
        <View style={styles.poster}>
          <Text style={{ fontSize: 24 }}>🖼️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.posterTitle}>{t('tools.collection.posterTitle')}</Text>
            <Text style={styles.posterSub}>{t('tools.collection.posterSub')}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  count: { fontFamily: fonts.bold, fontSize: 12, color: palette.rose700 },
  intro: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink600 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '18.4%', aspectRatio: 0.85, borderRadius: 14, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', gap: 2 },
  cellNext: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: palette.rose500, backgroundColor: palette.rose100 },
  cellLocked: { backgroundColor: palette.ink100 },
  emoji: { fontSize: 22, fontFamily: fonts.extrabold, color: palette.ink400 },
  week: { fontFamily: fonts.semibold, fontSize: 9.5, color: palette.ink600 },
  next: { fontFamily: fonts.semibold, fontSize: 12, color: palette.rose700, textAlign: 'center' },
  poster: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.violet50, borderRadius: 16, padding: 14 },
  posterTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  posterSub: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink600 },
});
