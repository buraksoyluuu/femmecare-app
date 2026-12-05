import { router } from 'expo-router';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import { openPaywall } from '@/features/pro/paywall';
import { fonts, palette } from '@/theme/tokens';

import type { Insight } from './model';

/** FC/Insight Card. Ücretsiz: ilk içgörü; PRO: tümü (örüntüler dahil). */
export function InsightCard({ insights, pro }: { insights: Insight[]; pro: boolean }) {
  const { t } = useTranslation();
  if (!insights.length) return null;
  const visible = pro ? insights : insights.filter((i) => i.kind !== 'pattern').slice(0, 1);
  const lockedPattern = !pro && insights.some((i) => i.kind === 'pattern');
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
      {lockedPattern && (
        <Pressable accessibilityRole="button" onPress={() => openPaywall('patterns')}>
          <Text style={styles.locked}>✨ {t('insight.patternLocked')}</Text>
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
      return t('insight.pregnancyWeek', { n: i.week });
    case 'periTrend':
      return t('insight.periTrend', { n: i.count });
  }
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.violet50, borderRadius: 20, padding: 16, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.violet600 },
  text: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink700 },
  locked: { fontFamily: fonts.bold, fontSize: 12, color: palette.violet600 },
  ask: { fontFamily: fonts.bold, fontSize: 12, color: palette.violet600, textAlign: 'right', paddingVertical: 12 },
});
