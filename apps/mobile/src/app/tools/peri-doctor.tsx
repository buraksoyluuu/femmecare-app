import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { fonts, palette } from '@/theme/tokens';

const OPTIONS = ['lifestyle', 'hormone', 'nonHormone', 'vaginal'] as const;
const PREP = ['symptoms', 'periods', 'meds', 'family', 'goals', 'questions'] as const;
const KEY = 'fc.periDoctor.prep';

/**
 * Perimenopoz: tedavi seçenekleri (genel bilgi) ve hekim randevusuna hazırlık listesi.
 * ⚕️⚖️ Metinler genel bilgilendirmedir; yayından önce hekim onayı gerekir.
 */
export default function PeriDoctor() {
  const { t } = useTranslation();
  const [done, setDone] = useState<Set<string>>(new Set());
  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((v) => v && setDone(new Set(JSON.parse(v) as string[])));
  }, []);
  const toggle = (k: string) =>
    setDone((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      void AsyncStorage.setItem(KEY, JSON.stringify([...n]));
      return n;
    });

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.periDoctor.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.intro}>{t('tools.periDoctor.intro')}</Text>

        <Text style={styles.h2}>{t('tools.periDoctor.optionsTitle')}</Text>
        {OPTIONS.map((k) => (
          <View key={k} style={styles.card}>
            <Text style={styles.cardTitle}>{t(`tools.periDoctor.opt.${k}.title`)}</Text>
            <Text style={styles.cardText}>{t(`tools.periDoctor.opt.${k}.body`)}</Text>
          </View>
        ))}

        <Text style={styles.h2}>{t('tools.periDoctor.prepTitle')}</Text>
        <View style={styles.card}>
          {PREP.map((k) => (
            <Pressable
              key={k}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done.has(k) }} aria-checked={done.has(k)}
              accessibilityLabel={t(`tools.periDoctor.prep.${k}`)}
              onPress={() => toggle(k)}
              style={styles.check}
            >
              <Text style={[styles.box, done.has(k) && styles.boxOn]}>{done.has(k) ? '✓' : ''}</Text>
              <Text style={styles.checkText}>{t(`tools.periDoctor.prep.${k}`)}</Text>
            </Pressable>
          ))}
          <Pressable accessibilityRole="link" onPress={() => router.push('/report')}>
            <Text style={styles.link}>📊 {t('tools.periDoctor.toReport')} →</Text>
          </Pressable>
        </View>

        <View style={styles.red}>
          <Text style={styles.redTitle}>🚨 {t('tools.periDoctor.redTitle')}</Text>
          <Text style={styles.redText}>{t('tools.periDoctor.redBody')}</Text>
        </View>
        <Text style={styles.disclaimer}>⚕️ {t('tools.periDoctor.disclaimer')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 20, gap: 12, paddingBottom: 40 },
  intro: { fontFamily: fonts.medium, fontSize: 15, color: palette.ink600, lineHeight: 22 },
  h2: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800, marginTop: 8 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 8 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800 },
  cardText: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink600, lineHeight: 21 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: '#D5D9E2', textAlign: 'center', fontFamily: fonts.bold, fontSize: 14.5, color: palette.white, lineHeight: 20 },
  boxOn: { backgroundColor: palette.rose700, borderColor: palette.rose700 },
  checkText: { flex: 1, fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink700 },
  link: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.rose700, paddingVertical: 12 },
  red: { backgroundColor: '#FDECEC', borderRadius: 18, padding: 16, gap: 6 },
  redTitle: { fontFamily: fonts.bold, fontSize: 14, color: palette.red600 },
  redText: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink700, lineHeight: 21 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500, textAlign: 'center' },
});
