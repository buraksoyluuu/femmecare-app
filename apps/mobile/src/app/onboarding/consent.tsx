import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';

import { Luna } from '@/components/fc/Luna';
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
  useEffect(() => {
    visit('OB2');
  }, [visit]);

  return (
    <StepScaffold
      title={t('ob.ob2.title')}
      hint={t('ob.ob2.body')}
      onBack={() => router.back()}
      primary={{ label: t('ob.continue'), disabled: !consentComplete(consent), onPress: () => router.replace('/onboarding/preparing') }}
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
      <CheckRow label={t('ob.ob2.age')} checked={consent.age18Plus} onToggle={() => setConsent({ age18Plus: !consent.age18Plus })} />
      <Text style={styles.note}>{t('ob.ob2.guestNote')}</Text>
    </StepScaffold>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
});
