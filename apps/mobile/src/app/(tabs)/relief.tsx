import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';

import { Button } from '@/components/fc/Button';
import { useArticles } from '@/features/content/api';
import { useProfile } from '@/features/cycle/api';
import { shadow } from '@/features/cycle/components';
import type { Mode } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

/** Kutu nefes: 4 sn al · 4 tut · 4 ver · 4 tut. */
const PHASES = ['inhale', 'hold', 'exhale', 'hold'] as const;
const PHASE_MS = 4000;

/**
 * Ağrı & Sakinleşme. ⚕️ Kramp ipuçları ve hekime başvuru metni jinekolog onayına tabidir.
 */
export default function Relief() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const articles = useArticles(i18n.language === 'tr' ? 'tr' : 'en', (profile.data?.mode ?? 'cycle') as Mode, 'relief');

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AppHeader />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {t('relief.title')}
        </Text>
        <Breathing />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('relief.tipsTitle')}</Text>
          {(['heat', 'move', 'water'] as const).map((k, i) => (
            <View key={k} style={styles.tip}>
              <Text style={styles.tipEmoji}>{['🔥', '🚶‍♀️', '💧'][i]}</Text>
              <View style={styles.flex}>
                <Text style={styles.tipTitle}>{t(`relief.${k}`)}</Text>
                <Text style={styles.tipSub}>{t(`relief.${k}Sub`)}</Text>
              </View>
            </View>
          ))}
          <Text style={styles.doctor}>⚕️ {t('relief.doctor')}</Text>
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

function Breathing() {
  const { t } = useTranslation();
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [scale] = useState(() => new Animated.Value(0.6));

  useEffect(() => {
    if (!running) return;
    const phase = PHASES[step % 4];
    AccessibilityInfo.announceForAccessibility?.(t(`relief.${phase}`));
    if (phase !== 'hold') {
      Animated.timing(scale, { toValue: phase === 'inhale' ? 1 : 0.6, duration: PHASE_MS, easing: Easing.inOut(Easing.ease), useNativeDriver: true }).start();
    }
    const id = setTimeout(() => setStep((s) => s + 1), PHASE_MS);
    return () => clearTimeout(id);
  }, [running, step, scale, t]);

  const stop = () => {
    setRunning(false);
    setStep(0);
    scale.stopAnimation();
    scale.setValue(0.6);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{t('relief.breath')}</Text>
      <Text style={styles.tipSub}>{t('relief.breathSub')}</Text>
      <View style={styles.stage}>
        <Animated.View style={[styles.circle, { transform: [{ scale }] }]} />
        <Text style={styles.phase} accessibilityLiveRegion="polite">
          {running ? t(`relief.${PHASES[step % 4]}`) : '🫁'}
        </Text>
      </View>
      {running && <Text style={styles.round}>{t('relief.rounds', { n: Math.floor(step / 4) + 1 })}</Text>}
      <Button label={running ? t('relief.stop') : t('relief.start')} kind={running ? 'soft' : 'primary'} onPress={running ? stop : () => setRunning(true)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  flex: { flex: 1 },
  title: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.ink800 },
  card: { backgroundColor: palette.white, borderRadius: 20, padding: 16, gap: 12, ...shadow },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  stage: { height: 200, alignItems: 'center', justifyContent: 'center' },
  circle: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: palette.violet100 },
  phase: { fontFamily: fonts.extrabold, fontSize: 18, color: palette.violet600 },
  round: { fontFamily: fonts.semibold, fontSize: 11, color: palette.ink500, textAlign: 'center' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tipEmoji: { fontSize: 22, width: 30, textAlign: 'center' },
  tipTitle: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink800 },
  tipSub: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
  doctor: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16, color: palette.ink700, backgroundColor: palette.violet50, borderRadius: 12, padding: 10 },
  article: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  chev: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink400 },
});
