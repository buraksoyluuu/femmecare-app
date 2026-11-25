import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useToolMutations } from '@/features/tools/api';
import { fonts, palette } from '@/theme/tokens';

const TOTAL = 120;
const IN = 4;
const OUT = 6;

/** PM3 serinleme nefesi: 2 dk, 4 sn al / 6 sn ver + pratik öneriler. "Geçti, kaydet" sıcak basmasını süresiyle kaydeder. */
export default function Cooling() {
  const { t } = useTranslation();
  const { insert } = useToolMutations('peri_events');
  const [startedAt] = useState(() => new Date());
  const [elapsed, setElapsed] = useState(0);
  const [scale] = useState(() => new Animated.Value(0.7));
  const cycle = IN + OUT;
  const inPhase = elapsed % cycle < IN;
  const phaseLeft = inPhase ? IN - (elapsed % cycle) : cycle - (elapsed % cycle);

  useEffect(() => {
    if (elapsed >= TOTAL) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [elapsed]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1, duration: IN * 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 0.7, duration: OUT * 1000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scale]);

  useEffect(() => {
    if (elapsed % cycle === 0 || elapsed % cycle === IN) AccessibilityInfo.announceForAccessibility(t(inPhase ? 'relief.inhale' : 'relief.exhale'));
  }, [elapsed, cycle, inPhase, t]);

  const left = Math.max(0, TOTAL - elapsed);
  const save = async () => {
    await insert.mutateAsync({
      kind: 'hot_flash',
      at: startedAt.toISOString(),
      intensity: 2,
      duration_sec: Math.max(1, Math.round((Date.now() - startedAt.getTime()) / 1000)),
    }).catch(() => undefined);
    router.back();
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.peri.cool.title')} />
      <View style={styles.body}>
        <Text style={styles.sub}>{t('tools.peri.cool.sub')}</Text>
        <Animated.View style={[styles.circle, { transform: [{ scale }] }]}>
          <Text style={styles.phase}>{t(inPhase ? 'relief.inhale' : 'relief.exhale')}</Text>
          <Text style={styles.count}>{phaseLeft}</Text>
        </Animated.View>
        <Text style={styles.left}>{t('tools.peri.cool.left', { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` })}</Text>
        <View style={styles.tips}>
          {(['water', 'layer', 'air'] as const).map((k) => (
            <Text key={k} style={styles.tip}>{t(`tools.peri.cool.tips.${k}`)}</Text>
          ))}
        </View>
        <Button label={t('tools.peri.cool.done')} onPress={save} loading={insert.isPending} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EEF7FC' },
  body: { flex: 1, padding: 20, gap: 16, justifyContent: 'center' },
  sub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600, textAlign: 'center' },
  circle: { alignSelf: 'center', width: 210, height: 210, borderRadius: 105, backgroundColor: '#9ED3EE', alignItems: 'center', justifyContent: 'center' },
  phase: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.white },
  count: { fontFamily: fonts.extrabold, fontSize: 48, color: palette.white },
  left: { fontFamily: fonts.bold, fontSize: 13, color: palette.ink700, textAlign: 'center' },
  tips: { backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 8 },
  tip: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink700 },
});
