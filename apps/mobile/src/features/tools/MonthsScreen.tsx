import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { pregnancyInfo, WEEKS } from '@/features/tools/pregnancy';
import { clampWeek, monthOf, MONTHS } from '@/features/tools/weeks';
import { fonts, palette } from '@/theme/tokens';

/** A1 Ay Ay Gelişim (sekme ve araç sayfası ortak): 10 ay; her ayın haftaları dokununca FR2/A2 hafta detayına gider. */
export function MonthsScreen({ inTab }: { inTab?: boolean }) {
  const { t } = useTranslation();
  const profile = useProfile();
  const lmp = profile.data?.pregnancy_lmp;
  const week = lmp ? pregnancyInfo(lmp, new Date()).week : null;
  const current = week ? monthOf(Math.max(1, week)) : null;

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('tools.months.title')} noBack={inTab} />
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.intro}>{t('tools.months.intro')}</Text>
        {MONTHS.map((m) => {
          const on = current === m.month;
          return (
            <View key={m.month} style={[styles.month, on && styles.monthOn]}>
              <View style={styles.monthHead}>
                <Text style={styles.monthTitle}>{t('tools.months.month', { m: m.month, from: m.from, to: m.to })}</Text>
                {on && <Text style={styles.active}>{t('tools.months.active')}</Text>}
              </View>
              <View style={styles.weeks}>
                {Array.from({ length: 4 }, (_, i) => m.from + i).map((w) => {
                  const c = WEEKS[clampWeek(w)];
                  return (
                    <Pressable
                      key={w}
                      accessibilityRole="button"
                      accessibilityLabel={t('tools.week.title', { w })}
                      onPress={() => router.push({ pathname: '/tools/week/[n]', params: { n: String(clampWeek(w)) } })}
                      style={[styles.weekChip, week === w && styles.weekChipOn]}
                    >
                      <Text style={styles.weekEmoji}>{w >= 4 ? c.emoji : '·'}</Text>
                      <Text style={[styles.weekNum, week === w && styles.weekNumOn]}>{t('tools.months.weekShort', { w })}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
        <Text style={styles.disclaimer}>⚕️ {t('tools.pregnancy.disclaimer')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 10, paddingBottom: 40 },
  intro: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600 },
  month: { backgroundColor: palette.white, borderRadius: 18, padding: 14, gap: 10, borderWidth: 1, borderColor: palette.line },
  monthOn: { borderColor: palette.rose500, borderWidth: 2 },
  monthHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  monthTitle: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  active: { fontFamily: fonts.bold, fontSize: 10.5, color: palette.white, backgroundColor: palette.rose500, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  weeks: { flexDirection: 'row', gap: 8 },
  weekChip: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, borderRadius: 12, backgroundColor: palette.ink50 },
  weekChipOn: { backgroundColor: palette.rose100 },
  weekEmoji: { fontSize: 20 },
  weekNum: { fontFamily: fonts.semibold, fontSize: 10.5, color: palette.ink600 },
  weekNumOn: { color: palette.rose700 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 10.5, color: palette.ink500, textAlign: 'center' },
});
