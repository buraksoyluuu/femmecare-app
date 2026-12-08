import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/fc/Button';
import { Luna } from '@/components/fc/Luna';
import { completeOnboarding } from '@/features/onboarding/service';
import { consentComplete, useOnboarding } from '@/features/onboarding/store';
import { fonts, palette, spacing } from '@/theme/tokens';

const MIN_MS = 1200; // gerçek hesaplama, 1,2–3 sn (Figma OB10)

/** OB10 Planın hazırlanıyor — cevaplar sunucuya kaydedilir, en az 1,2 sn gösterilir. */
export default function OB10() {
  const { t } = useTranslation();
  const answers = useOnboarding((s) => s.answers);
  const [phase, setPhase] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const qc = useQueryClient();

  useEffect(() => {
    // ⚖️ Açık rıza olmadan sağlık verisi sunucuya gönderilmez (B-28 sıra değişikliğinin güvencesi).
    if (!consentComplete(useOnboarding.getState().consent)) {
      router.replace('/onboarding/consent');
      return;
    }
    let alive = true;
    const started = Date.now();
    const ticker = setInterval(() => setPhase((p) => Math.min(2, p + 1)), 450);
    completeOnboarding(answers)
      .then(async () => {
        // Onboarding öncesi önbelleğe alınmış profil (varsayılan mod) yeni modu gölgelemesin.
        await qc.invalidateQueries();
        const wait = Math.max(0, MIN_MS - (Date.now() - started));
        await new Promise((r) => setTimeout(r, wait));
        if (alive) router.replace('/onboarding/plan');
      })
      .catch(() => alive && setFailed(true))
      .finally(() => clearInterval(ticker));
    return () => {
      alive = false;
      clearInterval(ticker);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return (
    <View style={styles.screen}>
      <Luna size={96} />
      <Text style={styles.title} accessibilityRole="header">
        {t('ob.ob10.title')}
      </Text>
      {(['s1', 's2', 's3'] as const).map((s, i) => (
        <Text key={s} style={[styles.step, i <= phase && styles.stepOn]}>
          {i < phase ? '✓ ' : '• '}
          {t(`ob.ob10.${s}`)}
        </Text>
      ))}
      {failed && (
        <View style={styles.retry}>
          <Text style={styles.error}>{t('common.error')}</Text>
          <Button label={t('common.retry')} onPress={() => {
              setFailed(false);
              setAttempt((a) => a + 1);
            }} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20, backgroundColor: palette.sand },
  title: { fontFamily: fonts.extrabold, fontSize: 21, color: palette.ink800, marginBottom: spacing.sm },
  step: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500 },
  stepOn: { color: palette.ink800, fontFamily: fonts.bold },
  retry: { alignSelf: 'stretch', gap: spacing.md, marginTop: spacing.xl },
  error: { fontFamily: fonts.medium, fontSize: 13.5, color: palette.red600, textAlign: 'center' },
});
