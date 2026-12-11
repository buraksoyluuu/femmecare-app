import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInterstitial } from '@/features/ads/useInterstitial';
import { track } from '@/features/analytics';

import { Ring } from '@/components/fc/Ring';
import { VoiceToggle } from '@/features/voice/VoiceToggle';
import { cueFor, showCount, useVoiceCoach } from '@/features/voice/coach';
import { fonts } from '@/theme/tokens';

/** Kutu nefes: 4 saniye al · 4 tut · 4 ver · 4 tut (relief kartındaki tarif ile aynı). */
const PHASES = [
  { key: 'in', id: 'inhale', sec: 4 },
  { key: 'hold1', id: 'hold', sec: 4 },
  { key: 'out', id: 'exhale', sec: 4 },
  { key: 'hold2', id: 'hold', sec: 4 },
] as const;
const CYCLES = 6;
const CYCLE_SEC = PHASES.reduce((a, p) => a + p.sec, 0);

/** X1 Kutu nefes (4-4-4-4 × 6 tur) — sesli rehberlik ve geri sayım. */
export default function Breathe() {
  const { t } = useTranslation();
  const coach = useVoiceCoach();
  const interstitial = useInterstitial();
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = CYCLES * CYCLE_SEC;
  const done = elapsed >= total;

  const inCycle = elapsed % CYCLE_SEC;
  const cycle = Math.min(CYCLES, Math.floor(elapsed / CYCLE_SEC) + 1);
  let acc = 0;
  let idx = 0;
  for (let i = 0; i < PHASES.length; i++) {
    if (inCycle < acc + PHASES[i].sec) {
      idx = i;
      break;
    }
    acc += PHASES[i].sec;
  }
  const phase = PHASES[idx];
  const left = phase.sec - (inCycle - acc);

  useEffect(() => {
    if (paused || done) return;
    const id = setTimeout(() => setElapsed((e) => e + 1), 1000);
    return () => clearTimeout(id);
  }, [elapsed, paused, done]);

  useEffect(() => {
    if (paused) return;
    if (done) {
      coach.say('done');
      interstitial('exercise_done');
      track('exercise_done', { kind: 'breathe' });
      return;
    }
    const cue = cueFor(phase.id, left, phase.sec);
    if (cue) coach.say(cue);
    if (left === phase.sec) AccessibilityInfo.announceForAccessibility(t(`relief.${phase.id}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, paused, done]);

  useEffect(() => () => coach.stop(), [coach]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.head}>
        <VoiceToggle dark />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.title}>{t('relief.breath')}</Text>
          <Text style={styles.sub}>{t('relief.cycle', { n: cycle, total: CYCLES })}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} style={styles.close}>
          <Feather name="x" size={16} color="#FFFFFF" />
        </Pressable>
      </View>

      <View style={styles.center}>
        <Ring size={236} stroke={12} progress={done ? 1 : (phase.sec - left + 1) / phase.sec} color="#EB5A73" track="#3A1E2E">
          <View style={styles.inner}>
            <Text style={styles.phase}>{done ? t('relief.done') : t(`relief.${phase.id}`)}</Text>
            {!done && <Text style={styles.count} accessibilityLiveRegion="polite">{showCount(left, phase.sec) ? left : ''}</Text>}
            {!done && <Text style={styles.unit}>{showCount(left, phase.sec) ? t('tools.kegel.sec') : ' '}</Text>}
          </View>
        </Ring>
      </View>

      <View style={styles.chips}>
        {PHASES.map((p, i) => (
          <View key={p.key} style={[styles.chip, i === idx && !done && styles.chipOn]}>
            <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.chipText, i === idx && !done && styles.chipTextOn]}>{t(`relief.${p.id}Short`)}</Text>
            <Text style={[styles.chipSec, i === idx && !done && styles.chipTextOn]}>{p.sec} {t('tools.kegel.sec')}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.hint}>{t('relief.hint')}</Text>

      <View style={styles.row}>
        {done ? (
          <Pressable accessibilityRole="button" onPress={() => setElapsed(0)} style={styles.ghost}>
            <Text style={styles.ghostText}>{t('tools.kegel.again')}</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setPaused((p) => !p)} style={styles.ghost}>
            <Text style={styles.ghostText}>{paused ? t('tools.kegel.resume') : t('tools.kegel.pause')}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.finish}>
          <Text style={styles.finishText}>{t('tools.kegel.finish')}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#101525' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, gap: 8 },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: '#FFFFFF' },
  sub: { fontFamily: fonts.medium, fontSize: 14.5, color: '#A9AEC0', marginTop: 4 },
  close: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#252B3D', alignItems: 'center', justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  inner: { width: 184, height: 184, borderRadius: 92, backgroundColor: '#2C1828', alignItems: 'center', justifyContent: 'center' },
  phase: { fontFamily: fonts.extrabold, fontSize: 19, color: '#F8C9D3' },
  count: { fontFamily: fonts.extrabold, fontSize: 48, color: '#FFFFFF', lineHeight: 56 },
  unit: { fontFamily: fonts.medium, fontSize: 13.5, color: '#A9AEC0' },
  chips: { flexDirection: 'row', gap: 6, paddingHorizontal: 20 },
  chip: { flex: 1, minHeight: 44, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 14, backgroundColor: '#252B3D', justifyContent: 'center', alignItems: 'center' },
  chipSec: { fontFamily: fonts.medium, fontSize: 11.5, color: '#9AA0B4' },
  chipOn: { backgroundColor: '#EB5A73' },
  chipText: { fontFamily: fonts.bold, fontSize: 13.5, color: '#D5D9E4' },
  chipTextOn: { color: '#FFFFFF' },
  hint: { fontFamily: fonts.medium, fontSize: 14.5, color: '#A9AEC0', textAlign: 'center', marginTop: 24, paddingHorizontal: 24 },
  row: { flexDirection: 'row', gap: 16, padding: 24, paddingBottom: 30 },
  ghost: { flex: 1, height: 46, borderRadius: 18, borderWidth: 1, borderColor: '#5A6075', backgroundColor: '#2E3445', alignItems: 'center', justifyContent: 'center' },
  ghostText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#FFFFFF' },
  finish: { flex: 1, height: 46, borderRadius: 18, backgroundColor: '#E1566E', alignItems: 'center', justifyContent: 'center' },
  finishText: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#FFFFFF' },
});
