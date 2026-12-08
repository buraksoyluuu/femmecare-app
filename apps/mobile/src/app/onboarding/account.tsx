import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SocialButtons } from '@/components/auth/SocialButtons';
import { Button } from '@/components/fc/Button';
import { Dialog } from '@/features/cycle/components';
import { profileDiffers, type Saved } from '@/features/onboarding/merge';
import { finalize } from '@/features/onboarding/model';
import { useOnboarding } from '@/features/onboarding/store';
import { StepScaffold } from '@/features/onboarding/ui';
import type { ProfilePatch } from '@/features/profile/api';
import { supabase } from '@/lib/supabase';
import { palette } from '@/theme/tokens';

/**
 * OB12 Planını kaydet — hesap (H3 buraya taşındı).
 * B-27: Google/Apple kimliği zaten başka bir hesaba aitse o hesaba girilir ve kayıtlar birleşir; profil (ad, mod)
 * farklıysa kullanıcıya sorulur — cevapları sessizce kaybolmaz.
 */
export default function OB12() {
  const { t } = useTranslation();
  const reset = useOnboarding((s) => s.reset);
  const answers = useOnboarding((s) => s.answers);
  const qc = useQueryClient();
  const [choice, setChoice] = useState<{ saved: Saved } | null>(null);
  const [busy, setBusy] = useState(false);

  const finish = () => {
    reset(); // taslak temizlenir
    router.replace('/today');
  };

  const afterSocial = async ({ linked }: { linked: boolean }) => {
    if (linked) return finish();
    const { data } = await supabase.from('profiles').select('display_name, mode').maybeSingle();
    if (data && profileDiffers(data as Saved, answers)) setChoice({ saved: data as Saved });
    else finish();
  };

  const applyNew = async () => {
    setBusy(true);
    const f = finalize(answers);
    const patch: ProfilePatch = { mode: f.mode };
    if (f.displayName?.trim()) patch.display_name = f.displayName.trim();
    if (f.mode === 'pregnancy' && f.lmpDate) patch.pregnancy_lmp = f.lmpDate;
    if ((f.mode === 'cycle' || f.mode === 'ttc') && f.cycleLength && !f.lengthsEstimated) {
      patch.avg_cycle_length = f.cycleLength;
      if (f.periodLength) patch.avg_period_length = f.periodLength;
    }
    const { data: auth } = await supabase.auth.getUser();
    if (auth.user) await supabase.from('profiles').update(patch).eq('id', auth.user.id);
    await qc.invalidateQueries();
    setBusy(false);
    finish();
  };

  const savedLabel = choice ? `${choice.saved.display_name ?? t('profile.guest')} · ${t(`ob.ob4.${choice.saved.mode ?? 'cycle'}.title`)}` : '';
  const f = finalize(answers);
  const newLabel = `${f.displayName ?? t('profile.guest')} · ${t(`ob.ob4.${f.mode}.title`)}`;

  return (
    <StepScaffold title={t('ob.ob12.title')} hint={t('ob.ob12.body')}>
      <View style={{ gap: 12 }}>
        <SocialButtons mode="signup" onDone={(r) => void afterSocial(r)} />
        <Button label={t('auth.signupCta')} kind="outline" onPress={() => router.push({ pathname: '/auth', params: { mode: 'signup' } })} />
        <Button label={t('ob.ob12.guest')} kind="ghost" onPress={finish} />
      </View>
      <Dialog
        visible={choice !== null}
        icon="🤝"
        iconBg={palette.violet50}
        title={t('ob.merge.title')}
        body={t('ob.merge.body', { saved: savedLabel, fresh: newLabel })}
        actions={[
          { label: t('ob.merge.keepSaved', { saved: savedLabel }), kind: 'primary', onPress: finish },
          { label: busy ? '…' : t('ob.merge.useNew', { fresh: newLabel }), kind: 'light', onPress: () => void applyNew() },
        ]}
      />
    </StepScaffold>
  );
}
