import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import { openPaywall } from '@/features/pro/paywall';
import { fonts, palette } from '@/theme/tokens';

import { PRO_KINDS, type Insight } from './model';

/** FC/Insight Card. Ücretsiz: ilk genel içgörü; PRO: tümü (örüntü, döngü aralığı, en sık belirti, ruh hali dengesi). */
export function InsightCard({ insights, pro }: { insights: Insight[]; pro: boolean }) {
  const { t } = useTranslation();
  if (!insights.length) return null;
  const visible = pro ? insights : insights.filter((i) => !PRO_KINDS.includes(i.kind)).slice(0, 1);
  const lockedCount = pro ? 0 : insights.length - visible.length;
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Luna size={28} />
        <Text style={styles.title}>{t('insight.title')}</Text>
      </View>
      {visible.map((i, idx) => (
        <Text key={idx} style={styles.text}>
          {textFor(i, t)}
        </Text>
      ))}
      {lockedCount > 0 && (
        <Pressable accessibilityRole="button" onPress={() => openPaywall('insights')}>
          <Text style={styles.locked}>✨ {t('insight.moreLocked', { count: lockedCount })}</Text>
        </Pressable>
      )}
      <Pressable accessibilityRole="button" onPress={() => router.push('/luna')}>
        <Text style={styles.ask}>{t('insight.askLuna')} →</Text>
      </Pressable>
    </View>
  );
}

function textFor(i: Insight, t: TFunction): string {
  switch (i.kind) {
    case 'phase':
      return t(`insight.phase.${i.phase}`);
    case 'pattern':
      return t('insight.pattern', { symptom: t(`log.item.${i.symptom}`).toLocaleLowerCase(), n: i.cycles });
    case 'streak':
      return t('insight.streak', { n: i.days });
    case 'logNudge':
      return t(i.mode === 'perimenopause' ? 'insight.logNudgePeri' : i.mode === 'pregnancy' ? 'insight.logNudgePreg' : 'insight.logNudge');
    case 'pregnancyWeek':
      // Haftaya özel tek cümle (genel "araçlara bak" yerine).
      return i.week >= 4 ? t('insight.pregnancyWeekFact', { n: i.week, fact: t(`tools.week.w.${Math.min(40, i.week)}`) }) : t('insight.pregnancyEarly', { n: Math.max(1, i.week) });
    case 'periTrend':
      return t('insight.periTrend', { n: i.count });
    case 'cycleRange':
      return t('insight.cycleRange', { min: i.min, max: i.max, avg: i.avg, n: i.cycles });
    case 'topSymptom':
      return t('insight.topSymptom', { symptom: t(`log.item.${i.symptom}`, { defaultValue: i.symptom }).toLocaleLowerCase(), n: i.days });
    case 'moodBalance':
      return t(i.good >= i.low ? 'insight.moodGood' : 'insight.moodLow', { good: i.good, low: i.low });
  }
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.violet50, borderRadius: 20, padding: 16, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.violet600 },
  text: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: palette.ink700 },
  locked: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600 },
  ask: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.violet600, textAlign: 'right', paddingVertical: 12 },
});
