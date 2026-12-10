import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { collection } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';
import { FruitArt } from '@/features/tools/FruitArt';

/** FR3 meyve koleksiyonu: geçilen haftalar açık, sıradaki geri sayımla, sonrakiler "?". */
export default function Collection() {
  const { t } = useTranslation();
  const profile = useProfile();
  const lmp = profile.data?.pregnancy_lmp;
  const [now] = useState(() => new Date());
  const info = lmp ? pregnancyInfo(lmp, now) : null;
  const items = collection(info?.week ?? 0, info?.day ?? 0);
  const opened = items.filter((i) => i.state === 'open').length;
  const next = items.find((i) => i.state === 'next');

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.collection.title')} right={<Text style={styles.count}>{opened} / {items.length}</Text>} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.intro}>{t('tools.collection.intro')}</Text>
        <View style={styles.grid}>
          {items.map((i) => {
            const current = i.week === info?.week;
            return (
              <Pressable
                key={i.week}
                accessibilityRole="button"
                disabled={i.state === 'locked'}
                accessibilityLabel={i.state === 'open' ? `${t('tools.collection.week', { w: i.week })} · ${t(`tools.fruit.${i.fruit}`)}` : t('tools.collection.locked')}
                onPress={() => router.push({ pathname: '/tools/week/[n]', params: { n: String(i.week) } })}
                style={styles.cell}
              >
                <View style={[styles.circle, i.state === 'open' && styles.circleOpen, current && styles.circleNow, i.state === 'next' && styles.circleNext]}>
                  {i.state === 'locked' ? (
                    // Madde 7: soru işareti yerine silik meyve silüeti
                    <View style={{ opacity: 0.18 }}>
                      <FruitArt fruit={i.fruit} emoji={i.emoji} size={34} dim />
                    </View>
                  ) : (
                    <FruitArt fruit={i.fruit} emoji={i.emoji} size={34} dim={i.state === 'next'} />
                  )}
                </View>
                <Text style={[styles.week, (current || i.state === 'next') && styles.weekNow]}>
                  {i.state === 'next' ? t('tools.collection.inDays', { n: i.daysLeft }) : t('tools.collection.week', { w: i.week })}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {next && (
          <Text style={styles.next}>
            {t('tools.collection.next', { w: next.week, fruit: `${next.emoji} ${t(`tools.fruit.${next.fruit}`)}`, n: next.daysLeft })}
          </Text>
        )}
        <Pressable accessibilityRole="button" onPress={() => router.push('/tools/poster')}>
        <LinearGradient colors={['#FBE4EC', '#ECE3FB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.poster}>
          <Text style={{ fontSize: 26 }}>🖼️</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.posterTitle}>{t('tools.collection.posterTitle')}</Text>
            <Text style={styles.posterSub}>{t('tools.collection.posterSub')}</Text>
          </View>
        </LinearGradient>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 12, paddingBottom: 40 },
  count: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#6D28D9' },
  intro: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink700 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: palette.white, borderRadius: 24, paddingVertical: 16, paddingHorizontal: 8, rowGap: 12 },
  cell: { width: '20%', alignItems: 'center', gap: 4 },
  circle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#F0F1F5', alignItems: 'center', justifyContent: 'center' },
  circleOpen: { backgroundColor: '#F3EEFD' },
  circleNow: { borderWidth: 2, borderColor: '#6D28D9', backgroundColor: '#EFE7FD' },
  circleNext: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#7C3AED', backgroundColor: '#F7F4FE' },
  emoji: { fontSize: 22, fontFamily: fonts.extrabold, color: '#62687C' },
  week: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#62687C' },
  weekNow: { fontFamily: fonts.extrabold, color: '#6D28D9' },
  next: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#6D28D9', textAlign: 'center' },
  poster: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 16 },
  posterTitle: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.ink800 },
  posterSub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600 },
});
