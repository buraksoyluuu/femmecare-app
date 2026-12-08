import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ActivityIndicator, Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useToolMutations } from '@/features/tools/api';
import { VoiceToggle } from '@/features/voice/VoiceToggle';
import { cueFor, showCount, useVoiceCoach } from '@/features/voice/coach';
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

  const coach = useVoiceCoach();
  useEffect(() => {
    if (elapsed >= TOTAL) {
      coach.say('done');
      return;
    }
    if (elapsed % cycle === 0 || elapsed % cycle === IN) AccessibilityInfo.announceForAccessibility(t(inPhase ? 'relief.inhale' : 'relief.exhale'));
    const cue = cueFor(inPhase ? 'inhale' : 'exhale', phaseLeft, inPhase ? IN : OUT);
    if (cue) coach.say(cue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed]);
  useEffect(() => () => coach.stop(), [coach]);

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

  const TIP_EMOJI = { water: '🧊', layer: '👕', air: '🌬️' } as const;
  return (
    <LinearGradient colors={['#8FC3F2', '#2F5EC4']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.screen}>
      <SafeAreaView style={styles.flex}>
        <View style={styles.top}>
          <VoiceToggle light />
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} style={styles.close} hitSlop={10}>
            <Feather name="x" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
        <View style={styles.body}>
          <Text style={styles.title}>{t('tools.peri.cool.title')}</Text>
          <Text style={styles.sub}>{t('tools.peri.cool.sub')}</Text>
          <View style={styles.rings}>
            <View style={styles.ring1} />
            <Animated.View style={[styles.ring2, { transform: [{ scale }] }]} />
            <View style={styles.circle}>
              <Text style={styles.phase}>{t(inPhase ? 'relief.inhale' : 'relief.exhale')}</Text>
              <Text style={styles.count}>{showCount(phaseLeft, inPhase ? IN : OUT) ? phaseLeft : '·'}</Text>
            </View>
          </View>
          <Text style={styles.left}>{t('tools.peri.cool.left', { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` })}</Text>
          <View style={styles.tips}>
            {(['water', 'layer', 'air'] as const).map((k) => (
              <View key={k} style={styles.tip}>
                <Text style={{ fontSize: 15 }}>{TIP_EMOJI[k]}</Text>
                <Text style={styles.tipText}>{t(`tools.peri.cool.tips.${k}`).replace(/^\S+\s/, '')}</Text>
              </View>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={save} disabled={insert.isPending} style={styles.cta}>
            {insert.isPending ? <ActivityIndicator color="#2F5EC4" /> : <Text style={styles.ctaText}>{t('tools.peri.cool.done')}</Text>}
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingTop: 8 },
  close: { padding: 8 },
  body: { flex: 1, paddingHorizontal: 24, gap: 14, paddingBottom: 24 },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.white },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.92)', marginTop: -6 },
  rings: { alignSelf: 'center', width: 250, height: 250, alignItems: 'center', justifyContent: 'center', marginVertical: 14 },
  ring1: { position: 'absolute', width: 250, height: 250, borderRadius: 125, backgroundColor: 'rgba(255,255,255,0.14)' },
  ring2: { position: 'absolute', width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.22)' },
  circle: { width: 130, height: 130, borderRadius: 65, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  phase: { fontFamily: fonts.extrabold, fontSize: 14, color: '#2F5EC4' },
  count: { fontFamily: fonts.extrabold, fontSize: 26, color: '#2F5EC4' },
  left: { fontFamily: fonts.bold, fontSize: 13, color: palette.white, textAlign: 'center' },
  tips: { gap: 8 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 18, paddingHorizontal: 15, height: 37 },
  tipText: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, color: palette.white },
  cta: { marginTop: 'auto', height: 42, borderRadius: 21, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#2F5EC4' },
});
