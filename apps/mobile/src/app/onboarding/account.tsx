import { track } from '@/features/analytics';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SocialButtons } from '@/components/auth/SocialButtons';
import { Button } from '@/components/fc/Button';
import { Dialog } from '@/features/cycle/components';
import { periodConflict, profileDiffers, type Saved } from '@/features/onboarding/merge';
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
  const { t, i18n } = useTranslation();
  const reset = useOnboarding((s) => s.reset);
  const answers = useOnboarding((s) => s.answers);
  const qc = useQueryClient();
  const [choice, setChoice] = useState<{ saved: Saved; conflict: string | null } | null>(null);
  const [busy, setBusy] = useState(false);

  const finish = (method: 'guest' | 'social' | 'merge' = 'guest') => {
    track('onboarding_account', { method });
    reset(); // taslak temizlenir
    router.replace('/today');
  };

  const lmp = answers.lastPeriodStart ?? null;

  const afterSocial = async ({ linked }: { linked: boolean }) => {
    if (linked) return finish('social');
    const [{ data }, { data: cycles }] = await Promise.all([
      supabase.from('profiles').select('display_name, mode').maybeSingle(),
      supabase.from('cycles').select('start_date'),
    ]);
    const conflict = periodConflict((cycles ?? []).map((c) => c.start_date as string), lmp);
    if (data && (conflict || profileDiffers(data as Saved, answers))) setChoice({ saved: data as Saved, conflict });
    else finish('social');
  };

  /** Çakışmada seçilmeyen regl kaydı silinir (kullanıcının açık seçimi). */
  const dropPeriod = async (start: string | null) => {
    if (!start) return;
    await supabase.from('cycles').delete().eq('start_date', start);
  };

  const keepSaved = async () => {
    setBusy(true);
    if (choice?.conflict) await dropPeriod(lmp);
    await qc.invalidateQueries();
    setBusy(false);
    finish('merge');
  };

  const applyNew = async () => {
    setBusy(true);
    if (choice?.conflict) await dropPeriod(choice.conflict);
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
    finish('merge');
  };

  const fmtD = (iso: string | null) =>
    iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long' }) : '—';
  const savedLabel = choice ? `${choice.saved.display_name ?? t('profile.guest')} · ${t(`ob.ob4.${choice.saved.mode ?? 'cycle'}.title`)}` : '';
  const f = finalize(answers);
  const newLabel = `${f.displayName ?? t('profile.guest')} · ${t(`ob.ob4.${f.mode}.title`)}`;

  return (
    <StepScaffold title={t('ob.ob12.title')} hint={t('ob.ob12.body')}>
      <View style={{ gap: 12 }}>
        <SocialButtons mode="signup" onDone={(r) => void afterSocial(r)} />
        <Button label={t('auth.signupCta')} kind="outline" onPress={() => {
          track('onboarding_account', { method: 'email' });
          router.push({ pathname: '/auth', params: { mode: 'signup' } });
        }} />
        <Button label={t('ob.ob12.guest')} kind="ghost" onPress={() => finish('guest')} />
      </View>
      <Dialog
        visible={choice !== null}
        icon="🤝"
        iconBg={palette.violet50}
        title={t('ob.merge.title')}
        body={
          choice?.conflict
            ? `${t('ob.merge.body', { saved: savedLabel, fresh: newLabel })}\n\n${t('ob.merge.period', { saved: fmtD(choice.conflict), fresh: fmtD(lmp) })}`
            : t('ob.merge.body', { saved: savedLabel, fresh: newLabel })
        }
        actions={[
          { label: busy ? '…' : t('ob.merge.keepSaved', { saved: savedLabel }), kind: 'primary', onPress: () => void keepSaved() },
          { label: busy ? '…' : t('ob.merge.useNew', { fresh: newLabel }), kind: 'light', onPress: () => void applyNew() },
        ]}
      />
    </StepScaffold>
  );
}
