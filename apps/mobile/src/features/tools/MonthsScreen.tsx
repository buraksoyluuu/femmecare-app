import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { pregnancyInfo } from '@/features/tools/pregnancy';
import { clampWeek, monthOf, MONTHS } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';

/**
 * 06 + A1 Ay Ay Gelişim: 10 aylık rehber. Geçmiş aylar ✓, aktif ay açıklamasıyla vurgulu, gelecek aylar kilitli.
 * Bir aya dokununca o ayın (aktifse bu haftanın) detayı açılır. ⚕️ Metinler jinekolog onayına tabidir.
 */
export function MonthsScreen({ inTab }: { inTab?: boolean }) {
  const { t } = useTranslation();
  const profile = useProfile();
  const lmp = profile.data?.pregnancy_lmp;
  const [now] = useState(() => new Date());
  const week = lmp ? pregnancyInfo(lmp, now).week : null;
  const current = week != null ? monthOf(Math.max(1, week)) : null;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {inTab ? <AppHeader /> : <ScreenHeader title={t('tools.months.title')} />}
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('tools.months.guide')}</Text>
          {MONTHS.map((m) => {
            const state = current == null ? 'open' : m.month < current ? 'done' : m.month === current ? 'active' : 'locked';
            const target = state === 'active' && week != null ? clampWeek(week) : clampWeek(m.from);
            const label = t('tools.months.month', { m: m.month, from: m.from, to: m.to });
            return (
              <Pressable
                key={m.month}
                accessibilityRole="button"
                accessibilityLabel={`${label}, ${t(`tools.months.${state === 'open' ? 'guide' : state}`)}`}
                disabled={state === 'locked'}
                onPress={() => router.push({ pathname: '/tools/week/[n]', params: { n: String(target) } })}
                style={[styles.row, state === 'active' && styles.rowOn]}
              >
                <View style={styles.rowHead}>
                  <Text style={[styles.rowText, state === 'active' && styles.rowTextOn, state === 'locked' && styles.rowTextOff]}>{label}</Text>
                  {state === 'done' && (
                    <View style={styles.check}>
                      <Feather name="check" size={11} color={palette.white} />
                    </View>
                  )}
                  {state === 'active' && <Text style={styles.active}>{t('tools.months.active')}</Text>}
                  {state === 'locked' && <Feather name="lock" size={12} color="#B4B9C7" />}
                  {state === 'open' && <Feather name="chevron-right" size={14} color="#8B91A6" />}
                </View>
                {state === 'active' && <Text style={styles.desc}>{t(`tools.months.desc.${m.month}`)}</Text>}
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.disclaimer}>⚕️ {t('tools.pregnancy.disclaimer')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, paddingTop: 37, gap: 12, paddingBottom: 40 },
  card: { backgroundColor: palette.white, borderRadius: 24, padding: 16, gap: 5 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800, marginBottom: 6 },
  row: { backgroundColor: '#F4F5F8', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, gap: 6, borderWidth: 1, borderColor: 'transparent' },
  rowOn: { backgroundColor: '#F3EEFD', borderColor: '#E4D8FB' },
  rowHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 14 },
  rowText: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink700 },
  rowTextOn: { color: '#3B0D6B' },
  rowTextOff: { color: '#A3A8B8' },
  check: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#10AE71', alignItems: 'center', justifyContent: 'center' },
  active: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#6D28D9', backgroundColor: '#E6DAFB', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: 'hidden' },
  desc: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink700 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 12.5, color: '#62687C', textAlign: 'center' },
});
