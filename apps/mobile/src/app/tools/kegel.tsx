import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { KEGEL, kegelStart, kegelTick, type KegelState } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/** X2 Kegel egzersizi: 3 set × 10 tekrar, 5 sn kasıl / 5 sn bırak. ⚕️ */
export default function Kegel() {
  const { t } = useTranslation();
  const [s, setS] = useState<KegelState | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!s || paused || s.phase === 'done') return;
    const id = setInterval(() => setS((x) => (x ? kegelTick(x) : x)), 1000);
    return () => clearInterval(id);
  }, [s, paused]);

  useEffect(() => {
    if (s && s.left === (s.phase === 'squeeze' ? KEGEL.squeeze : KEGEL.release)) {
      AccessibilityInfo.announceForAccessibility(t(`tools.kegel.${s.phase}`));
    }
  }, [s, t]);

  const phaseColor = s?.phase === 'squeeze' ? palette.rose500 : s?.phase === 'rest' ? palette.violet500 : palette.violet100;

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.kegel.title')} />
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
            <Text style={styles.big}>🎉</Text>
            <Text style={styles.lead}>{t('tools.kegel.done', { time: mmss(s.elapsed) })}</Text>
            <Button label={t('tools.kegel.again')} onPress={() => setS(kegelStart())} />
          </>
        ) : (
          <>
            <Text style={styles.setLabel}>{t('tools.kegel.set', { n: s.set, total: KEGEL.sets })}</Text>
            <View style={[styles.circle, { backgroundColor: phaseColor, transform: [{ scale: s.phase === 'squeeze' ? 0.85 : 1 }] }]}>
              <Text style={styles.phase}>{t(`tools.kegel.${s.phase}`).toUpperCase()}</Text>
              <Text style={styles.left} accessibilityLiveRegion="polite">{s.left}</Text>
            </View>
            <Text style={styles.hint}>{t('tools.kegel.pattern', { a: KEGEL.squeeze, b: KEGEL.release })}</Text>
            <View style={styles.stats}>
              <Stat value={`${s.rep} / ${KEGEL.reps}`} label={t('tools.kegel.rep')} />
              <Stat value={`${s.set} / ${KEGEL.sets}`} label={t('tools.kegel.setShort')} />
              <Stat value={mmss(s.elapsed)} label={t('tools.kegel.time')} />
            </View>
            <Text style={styles.hint}>{t('tools.kegel.breathe')}</Text>
            <View style={styles.row}>
              <Button style={{ flex: 1 }} kind="light" label={paused ? t('tools.kegel.resume') : t('tools.kegel.pause')} onPress={() => setPaused((p) => !p)} />
              <Button style={{ flex: 1 }} kind="dark" label={t('tools.kegel.finish')} onPress={() => setS({ ...s, phase: 'done' })} />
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
  body: { flex: 1, padding: 20, gap: 16, alignItems: 'stretch', justifyContent: 'center' },
  big: { fontSize: 64, textAlign: 'center' },
  lead: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800, textAlign: 'center', lineHeight: 22 },
  hint: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600, textAlign: 'center' },
  setLabel: { fontFamily: fonts.bold, fontSize: 13, color: palette.rose700, textAlign: 'center' },
  circle: { alignSelf: 'center', width: 200, height: 200, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  phase: { fontFamily: fonts.extrabold, fontSize: 14, letterSpacing: 2, color: palette.white },
  left: { fontFamily: fonts.extrabold, fontSize: 54, color: palette.white },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: palette.white, borderRadius: 14, padding: 10, alignItems: 'center' },
  statValue: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  statLabel: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500 },
  row: { flexDirection: 'row', gap: 10 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500, textAlign: 'center' },
});
