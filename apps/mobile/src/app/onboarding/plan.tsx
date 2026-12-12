import { router } from 'expo-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { track } from '@/features/analytics';
import { Luna } from '@/components/fc/Luna';
import { planInsights } from '@/features/onboarding/plan';
import { useOnboarding } from '@/features/onboarding/store';
import { StepScaffold } from '@/features/onboarding/ui';
import { fonts, palette, radius } from '@/theme/tokens';

/** OB11 Planın hazır — 2 kişisel tespit. ⚕️ Tahmin cümlesi altında bilgilendirme uyarısı. */
export default function OB11() {
  const { t, i18n } = useTranslation();
  const answers = useOnboarding((s) => s.answers);
  const insights = useMemo(() => planInsights(answers, new Date()), [answers]);

  const fmt = (iso: string) =>
    new Date(iso + 'T12:00:00').toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long' });
  const render = (key: string, params?: Record<string, string | number>) => {
    const p = { ...params };
    for (const k of ['date', 'from', 'to']) if (typeof p[k] === 'string') p[k] = fmt(p[k] as string);
    if (typeof p.slot === 'string') p.slot = t(`ob.ob9.${p.slot}`).toLowerCase();
    return t(key, p);
  };

  const name = answers.displayName?.trim();
  return (
    <StepScaffold
      title={t('ob.ob11.title', { nameSuffix: name ? `, ${name}` : '' })}
      primary={{ label: t('ob.ob11.cta'), onPress: () => {
        track('onboarding_step', { screen: 'OB12' });
        router.replace('/onboarding/account');
      } }}
    >
      <Luna size={72} />
      {insights.map((r, i) => (
        <View key={i} style={styles.card} testID={`insight-${i}`}>
          <Text style={styles.cardText}>{render(r.key, r.params)}</Text>
        </View>
      ))}
      <Text style={styles.disclaimer}>{t('ob.ob11.disclaimer')}</Text>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: palette.white, borderRadius: radius.md, padding: 16, borderLeftWidth: 4, borderLeftColor: palette.violet600 },
  cardText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 20, color: palette.ink800 },
  disclaimer: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
});
