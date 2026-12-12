import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInterstitial } from '@/features/ads/useInterstitial';
import { track } from '@/features/analytics';

import { Button } from '@/components/fc/Button';
import { Ring } from '@/components/fc/Ring';
import { ScreenHeader } from '@/components/ScreenHeader';
import { KEGEL, kegelStart, kegelTick, type KegelState } from '@/features/tools/weeks';
import { VoiceToggle } from '@/features/voice/VoiceToggle';
import { cueFor, showCount, useVoiceCoach } from '@/features/voice/coach';
import { fonts, palette } from '@/theme/tokens';

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** X2 Kegel egzersizi: 3 set × 10 tekrar, 5 sn kasıl / 5 sn bırak. ⚕️ */
export default function Kegel() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'tr' ? 'tr-TR' : 'en-GB';
  const { autostart } = useLocalSearchParams<{ autostart?: string }>();
  const [s, setS] = useState<KegelState | null>(() => (autostart === '1' ? kegelStart() : null));
  const [paused, setPaused] = useState(false);
  /** Erken bitirildiyse tamamlanan tekrar sayısı (tam set kutlaması yerine nötr özet). */
  const [early, setEarly] = useState<number | null>(null);

  useEffect(() => {
    if (!s || paused || s.phase === 'done') return;
    const id = setInterval(() => setS((x) => (x ? kegelTick(x) : x)), 1000);
    return () => clearInterval(id);
  }, [s, paused]);

  const coach = useVoiceCoach();
  const interstitial = useInterstitial();
  useEffect(() => {
    if (!s || paused) return;
    if (s.phase === 'done') {
      if (early != null) {
        track('exercise_partial', { kind: 'kegel', reps: early });
        return;
      }
      coach.say('done');
      interstitial('exercise_done');
      track('exercise_done', { kind: 'kegel' });
      return;
    }
    const total = s.phase === 'squeeze' ? KEGEL.squeeze : s.phase === 'rest' ? KEGEL.restBetweenSets : KEGEL.release;
    if (s.left === total) AccessibilityInfo.announceForAccessibility(t(`tools.kegel.${s.phase}`));
    const cue = cueFor(s.phase, s.left, total);
    if (cue) coach.say(cue);
    // Sesli koç yalnızca saniye değişiminde konuşur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, paused]);
  useEffect(() => () => coach.stop(), [coach]);

  const total = s?.phase === 'squeeze' ? KEGEL.squeeze : s?.phase === 'rest' ? KEGEL.restBetweenSets : KEGEL.release;
  const progress = s ? (total - s.left + 1) / total : 0;

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.kegel.title')} right={<VoiceToggle />} />
      <View style={styles.body}>
        {!s ? (
          <>
            <Text style={styles.big}>🌸</Text>
            <Text style={styles.lead}>{t('tools.kegel.intro', { sets: KEGEL.sets, reps: KEGEL.reps })}</Text>
            <Text style={styles.hint}>{t('tools.kegel.hint')}</Text>
            <Button label={t('tools.kegel.start')} onPress={() => setS(kegelStart())} />
          </>
        ) : s.phase === 'done' ? (
          <>
            <Text style={styles.big}>{early === 0 ? '🌙' : early != null ? '🌸' : '🎉'}</Text>
            <Text style={styles.lead}>
              {early === 0 ? t('tools.kegel.none') : early != null ? t('tools.kegel.partial', { count: early, total: KEGEL.sets * KEGEL.reps }) : t('tools.kegel.done', { time: mmss(s.elapsed) })}
            </Text>
            <Button
              label={t('tools.kegel.again')}
              onPress={() => {
                setEarly(null);
                setS(kegelStart());
              }}
            />
          </>
        ) : (
          <>
            <Text style={styles.setLabel}>{t('tools.kegel.set', { n: s.set, total: KEGEL.sets })}</Text>
            <View style={{ alignSelf: 'center' }}>
              <Ring size={208} stroke={8} progress={progress} color="#7C3AED" track="#E4D8FB">
                <View style={[styles.circle, s.phase !== 'squeeze' && styles.circleSoft]}>
                  <Text style={[styles.phase, s.phase !== 'squeeze' && styles.phaseSoft]}>{t(`tools.kegel.${s.phase}`).toLocaleUpperCase(locale)}</Text>
                  <Text style={[styles.left, s.phase !== 'squeeze' && styles.phaseSoft]} accessibilityLiveRegion="polite">{showCount(s.left, total) ? s.left : ''}</Text>
                </View>
              </Ring>
            </View>
            <View style={styles.bars}>
              <View style={styles.barCol}>
                <View style={[styles.bar, s.phase === 'squeeze' && styles.barOn]} />
                <Text style={[styles.barText, s.phase === 'squeeze' && styles.barTextOn]}>{t('tools.kegel.squeeze')} · {KEGEL.squeeze} {t('tools.kegel.sec')}</Text>
              </View>
              <View style={styles.barCol}>
                <View style={[styles.bar, s.phase !== 'squeeze' && styles.barOn]} />
                <Text style={[styles.barText, s.phase !== 'squeeze' && styles.barTextOn]}>{t(s.phase === 'rest' ? 'tools.kegel.rest' : 'tools.kegel.release')} · {s.phase === 'rest' ? KEGEL.restBetweenSets : KEGEL.release} {t('tools.kegel.sec')}</Text>
              </View>
            </View>
            <View style={styles.stats}>
              <Stat value={`${s.rep} / ${KEGEL.reps}`} label={t('tools.kegel.rep')} />
              <Stat value={`${s.set} / ${KEGEL.sets}`} label={t('tools.kegel.setShort')} />
              <Stat value={mmss(s.elapsed)} label={t('tools.kegel.time')} />
            </View>
            <Text style={styles.hint}>{t('tools.kegel.breathe')}</Text>
            <View style={styles.row}>
              <Pressable accessibilityRole="button" onPress={() => setPaused((p) => !p)} style={styles.pauseBtn}>
                <Text style={styles.pauseText}>{paused ? t('tools.kegel.resume') : t('tools.kegel.pause')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => {
                  setEarly((s.set - 1) * KEGEL.reps + (s.phase === 'release' || s.phase === 'rest' ? s.rep : s.rep - 1));
                  setS({ ...s, phase: 'done' });
                }} style={styles.finishBtn}>
                <Text style={styles.finishText}>{t('tools.kegel.finish')}</Text>
              </Pressable>
            </View>
          </>
        )}
        <Text style={styles.disclaimer}>⚕️ {t('tools.kegel.disclaimer')}</Text>
      </View>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { flex: 1, padding: 15, gap: 18, alignItems: 'stretch', justifyContent: 'center' },
  big: { fontSize: 64, textAlign: 'center' },
  lead: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800, textAlign: 'center', lineHeight: 22 },
  hint: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', textAlign: 'center' },
  setLabel: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7C3AED', textAlign: 'center' },
  circle: { width: 168, height: 168, borderRadius: 84, backgroundColor: '#7C3AED', alignItems: 'center', justifyContent: 'center' },
  circleSoft: { backgroundColor: '#EFE7FD' },
  phase: { fontFamily: fonts.extrabold, fontSize: 19, letterSpacing: 0.5, color: palette.white },
  phaseSoft: { color: '#6D28D9' },
  left: { fontFamily: fonts.extrabold, fontSize: 40, color: palette.white },
  bars: { flexDirection: 'row', gap: 16, paddingHorizontal: 9 },
  barCol: { flex: 1, gap: 8, alignItems: 'center' },
  bar: { alignSelf: 'stretch', height: 10, borderRadius: 5, backgroundColor: '#E4D8FB' },
  barOn: { backgroundColor: '#7C3AED' },
  barText: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#62687C' },
  barTextOn: { fontFamily: fonts.extrabold, color: '#7C3AED' },
  stats: { flexDirection: 'row', backgroundColor: palette.white, borderRadius: 18, paddingVertical: 14 },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  statLabel: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C' },
  row: { flexDirection: 'row', gap: 16, paddingHorizontal: 9 },
  pauseBtn: { flex: 1, height: 46, borderRadius: 18, borderWidth: 1, borderColor: '#DDE0E8', backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  pauseText: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  finishBtn: { flex: 1, height: 46, borderRadius: 18, backgroundColor: '#E1566E', alignItems: 'center', justifyContent: 'center' },
  finishText: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.white },
  disclaimer: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500, textAlign: 'center' },
});
