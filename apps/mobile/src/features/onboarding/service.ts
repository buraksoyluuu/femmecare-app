import i18n from '@/i18n';
import { supabase } from '@/lib/supabase';
import { track } from '@/features/analytics';

import { finalize, type Answers } from './model';

/** ⚖️ Rıza metni sürümü — hukuk onaylı metin yayınlanınca artırılır. */
import { LEGAL_VERSION } from '@/features/legal/docs';
export const CONSENT_VERSION = LEGAL_VERSION;

export async function completeOnboarding(answers: Answers) {
  track('onboarding_complete');
  const a = finalize(answers);
  const { error } = await supabase.rpc('complete_onboarding', {
    payload: {
      displayName: a.displayName ?? null,
      mode: a.mode,
      lastPeriodStart: a.lastPeriodStart ?? null,
      regularity: a.regularity ?? null,
      cycleLength: a.cycleLength ?? null,
      periodLength: a.periodLength ?? null,
      lengthsEstimated: a.lengthsEstimated ?? false,
      lmpDate: a.lmpDate ?? null,
      lastPeriodRange: a.lastPeriodRange ?? null,
      favoriteSymptoms: a.favoriteSymptoms,
      notification: a.notification,
      consent: { version: CONSENT_VERSION, healthData: true, age18Plus: true },
    },
  });
  if (error) throw error;

  // Cihaz dili profile yazılır; aksi halde varsayılan 'tr' İngilizce kullanıcıya uygulanırdı.
  const { data: auth } = await supabase.auth.getUser();
  if (auth.user) {
    const by = answers.birthYear && answers.birthYear >= 1940 && answers.birthYear <= new Date().getFullYear() - 13 ? answers.birthYear : null;
    await supabase.from('profiles').update({ language: i18n.language === 'tr' ? 'tr' : 'en', ...(by ? { birth_year: by } : {}) } as never).eq('id', auth.user.id);
  }
}

export async function isOnboarded(): Promise<boolean> {
  const { data } = await supabase.from('profiles').select('onboarding_completed_at').maybeSingle();
  return Boolean(data?.onboarding_completed_at);
}
