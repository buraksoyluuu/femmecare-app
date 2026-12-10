import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';

import { Button } from '@/components/fc/Button';
import { useArticles } from '@/features/content/api';
import { useProfile } from '@/features/cycle/api';
import { shadow } from '@/features/cycle/components';
import { modeConfig } from '@/features/mode/config';
import type { Mode } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

/** Kutu nefes: 4 sn al · 4 tut · 4 ver · 4 tut. */

/**
 * Ağrı & Sakinleşme. ⚕️ Kramp ipuçları ve hekime başvuru metni jinekolog onayına tabidir.
 */
/** Madde 1: Rahatla içeriği moda göre. ⚕️ Metinler bilgilendirme amaçlıdır. */
const RELIEF_TIPS: Record<'cramp' | 'hotFlash' | 'pregnancy', { id: string; emoji: string; route?: string }[]> = {
  cramp: [
    { id: 'heat', emoji: '♨️' },
    { id: 'move', emoji: '🚶‍♀️' },
    { id: 'water', emoji: '💧' },
  ],
  hotFlash: [
    { id: 'cooling', emoji: '❄️', route: '/tools/cooling' },
    { id: 'layers', emoji: '🧥' },
    { id: 'sleep', emoji: '🌙' },
    { id: 'pelvic', emoji: '💪', route: '/tools/kegel' },
  ],
  pregnancy: [
    { id: 'back', emoji: '🦴' },
    { id: 'sleepPos', emoji: '🛏️' },
    { id: 'breath', emoji: '🌬️', route: '/tools/breathe' },
  ],
};

export default function Relief() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const mode = (profile.data?.mode ?? 'cycle') as Mode;
  const set = modeConfig(mode).relief;
  const articles = useArticles(i18n.language === 'tr' ? 'tr' : 'en', (profile.data?.mode ?? 'cycle') as Mode, 'relief');

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {t('tabs.relief')}
        </Text>
        <Text style={styles.subtitle}>{t(`relief.sub.${set}`)}</Text>
        <Breathing />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t(`relief.sets.${set}.title`)}</Text>
          {RELIEF_TIPS[set].map((k) => (
            <Pressable
              key={k.id}
              disabled={!k.route}
              accessibilityRole={k.route ? 'button' : undefined}
              onPress={() => k.route && router.push(k.route as never)}
              style={styles.tip}
            >
              <Text style={styles.tipEmoji}>{k.emoji}</Text>
              <View style={styles.flex}>
                <Text style={styles.tipTitle}>{t(`relief.sets.${set}.${k.id}`)}</Text>
                <Text style={styles.tipSub}>{t(`relief.sets.${set}.${k.id}Sub`)}</Text>
              </View>
              {k.route ? <Text style={styles.tipSub}>›</Text> : null}
            </Pressable>
          ))}
          <Text style={styles.doctor}>⚕️ {t(`relief.sets.${set}.doctor`)}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('relief.articles')}</Text>
          {articles.data?.length ? (
            articles.data.map((a) => (
              <Pressable key={a.id} accessibilityRole="link" style={styles.article} onPress={() => router.push({ pathname: '/article/[id]', params: { id: a.id } })}>
                <Text style={styles.tipEmoji}>{a.cover_emoji ?? '📖'}</Text>
                <View style={styles.flex}>
                  <Text style={styles.tipTitle}>{a.title}</Text>
                  {a.read_minutes ? <Text style={styles.tipSub}>{t('content.minutes', { n: a.read_minutes })}</Text> : null}
                </View>
                <Text style={styles.chev}>›</Text>
              </Pressable>
            ))
          ) : (
            <Text style={styles.tipSub}>{t('content.empty')}</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** X1 nefes egzersizine giriş kartı (tam ekran, sesli rehberlik). */
function Breathing() {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t('relief.breath')}</Text>
      <Text style={styles.tipSub}>{t('relief.breathSub')}</Text>
      <View style={styles.stage}>
        <View style={styles.circle} />
        <Text style={styles.phase}>🫁</Text>
      </View>
      <Button label={t('relief.start')} onPress={() => router.push('/tools/breathe')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  flex: { flex: 1 },
  subtitle: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink700, marginTop: -8 },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800 },
  card: { backgroundColor: palette.white, borderRadius: 20, padding: 16, gap: 12, ...shadow },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  stage: { height: 200, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: palette.violet100 },
  phase: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.violet600 },
  round: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tipEmoji: { fontSize: 22, width: 30, textAlign: 'center' },
  tipTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.ink800 },
  tipSub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  doctor: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink700, backgroundColor: palette.violet50, borderRadius: 12, padding: 10 },
  article: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  chev: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink400 },
});
