import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { Luna } from '@/components/fc/Luna';
import { track } from '@/features/analytics';
import { consentComplete, useOnboarding } from '@/features/onboarding/store';
import { CheckRow, StepScaffold } from '@/features/onboarding/ui';
import { fonts, palette } from '@/theme/tokens';

/**
 * B-28: Onam artık ilk ekran değil; sorular cihazda (sunucuya gönderilmeden) toplanır, kayıttan hemen önce açık rıza alınır.
 * OB2 Güven — açık rıza + 18 yaş (E2 kuralları aynen). Üçü de işaretlenmeden devam edilemez.
 * ⚖️ KVKK aydınlatma ve açık rıza metinleri hukuk onayı bekliyor; "Oku" şimdilik yer tutucu sayfaya gider.
 */
export default function OB2() {
  const { t } = useTranslation();
  const consent = useOnboarding((s) => s.consent);
  const setConsent = useOnboarding((s) => s.setConsent);
  const visit = useOnboarding((s) => s.visit);
  const birthYear = useOnboarding((s) => s.answers.birthYear);
  // Doğum yılı girildiyse yaş kutusu tekrar sorulmaz: kesin 18+ ise işaretli gelir, 18 altıysa devam edilemez.
  const age = birthYear ? new Date().getFullYear() - birthYear : null;
  const minor = age != null && age < 18;
  useEffect(() => {
    visit('OB2');
  }, [visit]);
  useEffect(() => {
    if (age != null && age >= 19 && !consent.age18Plus) setConsent({ age18Plus: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [age]);

  return (
    <StepScaffold
      title={t('ob.ob2.title')}
      hint={t('ob.ob2.body')}
      onBack={() => router.back()}
      primary={{ label: t('ob.continue'), disabled: minor || !consentComplete(consent), onPress: () => {
        track('onboarding_consent');
        router.replace('/onboarding/preparing');
      } }}
    >
      <Luna size={56} />
      <CheckRow
        label={t('ob.ob2.kvkk')}
        checked={consent.kvkkRead}
        onToggle={() => setConsent({ kvkkRead: !consent.kvkkRead })}
        onRead={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'kvkk' } })}
        readLabel={t('ob.ob2.read')}
      />
      <CheckRow
        label={t('ob.ob2.health')}
        checked={consent.healthData}
        onToggle={() => setConsent({ healthData: !consent.healthData })}
        onRead={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'health' } })}
        readLabel={t('ob.ob2.read')}
      />
      {minor ? (
        <Text style={styles.minor} accessibilityLiveRegion="polite">{t('ob.ob2.minor')}</Text>
      ) : (
        <CheckRow label={t('ob.ob2.age')} checked={consent.age18Plus} onToggle={() => setConsent({ age18Plus: !consent.age18Plus })} />
      )}
      <Text style={styles.note}>{t('ob.ob2.guestNote')}</Text>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  minor: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 20, color: palette.rose700, backgroundColor: palette.rose100, borderRadius: 14, padding: 12 },
  note: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
});
