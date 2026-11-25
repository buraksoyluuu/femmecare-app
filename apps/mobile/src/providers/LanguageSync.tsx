import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useProfile } from '@/features/cycle/api';
import { useAuth } from '@/providers/AuthProvider';

/** Profilde kayıtlı dil tercihini (Profil › Dil) uygulamaya uygular. */
export function LanguageSync() {
  const { session } = useAuth();
  if (!session) return null;
  return <Apply />;
}

function Apply() {
  const { i18n } = useTranslation();
  const profile = useProfile();
  const lang = profile.data?.language;
  useEffect(() => {
    if (lang && lang !== i18n.language) i18n.changeLanguage(lang);
  }, [lang, i18n]);
  return null;
}
