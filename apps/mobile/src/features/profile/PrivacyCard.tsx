import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { useProfile } from '@/features/cycle/api';
import { useUpdateProfile } from '@/features/profile/api';
import { Section } from '@/features/profile/ui';
import { lockAvailable, setAppLock, useAppLock } from '@/features/security/lockStore';
import { fonts, palette } from '@/theme/tokens';

/** Madde 9: Profil'de görünür "Gizlilik" kartı — uygulama kilidi + bildirim içeriğini gizle (paylaşılan telefon/aile). */
export function PrivacyCard() {
  const { t } = useTranslation();
  const profile = useProfile();
  const update = useUpdateProfile();
  const lockOn = useAppLock((x) => x.enabled);
  const [lockOk, setLockOk] = useState(false);
  useEffect(() => {
    void lockAvailable().then(setLockOk);
  }, []);
  return (
    <Section title={`🔒 ${t('privacyCard.title')}`}>
      {lockOk && (
        <Row
          label={t('appLock.toggle')}
          hint={t('appLock.hint')}
          value={lockOn}
          onChange={(v) => void setAppLock(v, t('appLock.prompt'), t('common.cancel'))}
        />
      )}
      <Row
        label={t('notifSettings.private.title')}
        hint={t('notifSettings.private.sub')}
        value={!!profile.data?.notif_private}
        onChange={(v) => update.mutate({ notif_private: v })}
      />
    </Section>
  );
}

function Row({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1 }}>
        <Text style={s.label}>{label}</Text>
        <Text style={s.hint}>{hint}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: palette.violet600, false: palette.ink200 }} thumbColor={palette.white} accessibilityLabel={label} />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  label: { fontFamily: fonts.bold, fontSize: 15, color: palette.ink800 },
  hint: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: palette.ink600 ?? palette.ink700 },
});
