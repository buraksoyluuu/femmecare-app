import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SocialButtons } from '@/components/auth/SocialButtons';
import { Button } from '@/components/fc/Button';
import { useOnboarding } from '@/features/onboarding/store';
import { StepScaffold } from '@/features/onboarding/ui';

/**
 * OB12 Planını kaydet — hesap (H3 buraya taşındı).
 * Hangi yol seçilirse seçilsin aynı kullanıcı devam eder; onboarding bir daha gösterilmez.
 * PR1 (bir kez) paywall, abonelik altyapısı (RevenueCat) kurulunca buraya eklenecek.
 */
export default function OB12() {
  const { t } = useTranslation();
  const reset = useOnboarding((s) => s.reset);

  const finish = () => {
    reset(); // taslak temizlenir
    router.replace('/today');
  };

  return (
    <StepScaffold title={t('ob.ob12.title')} hint={t('ob.ob12.body')}>
      <View style={{ gap: 12 }}>
        <SocialButtons mode="signup" onDone={finish} />
        <Button label={t('auth.signupCta')} kind="outline" onPress={() => router.push({ pathname: '/auth', params: { mode: 'signup' } })} />
        <Button label={t('ob.ob12.guest')} kind="ghost" onPress={finish} />
      </View>
    </StepScaffold>
  );
}
