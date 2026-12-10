import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { showFertilityChance } from '@/features/onboarding/model';
import { lockAvailable, setAppLock, useAppLock } from '@/features/security/lockStore';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '@/components/fc/Chip';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useProfile } from '@/features/cycle/api';
import { LIMITS, type Regularity } from '@/features/onboarding/model';
import { Stepper } from '@/features/onboarding/ui';
import { useUpdateProfile, type ProfilePatch } from '@/features/profile/api';
import { profileStyles as styles, Section } from '@/features/profile/ui';
import { palette } from '@/theme/tokens';
import type { NotifSlot } from '@/types/database';

/** B-40: Profil'den ayrılan Ayarlar — döngü, bildirim, dil. */
export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const update = useUpdateProfile();
  const [permDenied, setPermDenied] = useState(false);
  const lockOn = useAppLock((x) => x.enabled);
  const [lockOk, setLockOk] = useState(false);
  useEffect(() => {
    void lockAvailable().then(setLockOk);
  }, []);
  const p = profile.data;
  if (!p) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.violet600} />
      </View>
    );
  }
  const patch = (body: ProfilePatch) => update.mutate(body);
  const toggleNotif = async (on: boolean) => {
    if (on) {
      const res = await Notifications.requestPermissionsAsync().catch(() => ({ granted: false }));
      if (!res.granted) {
        setPermDenied(true);
        return patch({ notif_enabled: false });
      }
    }
    setPermDenied(false);
    patch({ notif_enabled: on });
  };
  const setLanguage = (lng: 'tr' | 'en') => {
    i18n.changeLanguage(lng);
    patch({ language: lng });
  };
  const isCycle = p.mode === 'cycle' || p.mode === 'ttc';

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('profile.settings')} />
      <ScrollView contentContainerStyle={styles.body}>
        {isCycle && (
          <Section title={t('profile.cycle')} hint={t('profile.cycleHint')}>
            <Stepper
              label={t('ob.ob7.cycle')}
              value={p.avg_cycle_length ?? 28}
              min={LIMITS.cycleLength.min}
              max={LIMITS.cycleLength.max}
              format={(n) => t('ob.ob7.days', { n })}
              onChange={(n) => patch({ avg_cycle_length: n })}
            />
            <Stepper
              label={t('ob.ob7.period')}
              value={p.avg_period_length ?? 5}
              min={LIMITS.periodLength.min}
              max={LIMITS.periodLength.max}
              format={(n) => t('ob.ob7.days', { n })}
              onChange={(n) => patch({ avg_period_length: n })}
            />
            <Text style={styles.label}>{t('profile.regularity')}</Text>
            <View style={styles.chips}>
              {(['regular', 'irregular', 'unsure', 'pcos'] as Regularity[]).map((r) => (
                <Chip key={r} label={t(`ob.ob6.${r}`)} selected={p.regularity === r} onPress={() => patch({ regularity: r })} />
              ))}
            </View>
          </Section>
        )}

        <Section title={t('profile.notif')}>
          <View style={styles.switchRow}>
            <Text style={styles.label}>{t('profile.notifEnabled')}</Text>
            <Switch
              value={p.notif_enabled}
              onValueChange={toggleNotif}
              trackColor={{ true: palette.violet600, false: palette.ink200 }}
              thumbColor={palette.white}
              accessibilityLabel={t('profile.notifEnabled')}
            />
          </View>
          {permDenied && (
            <Pressable onPress={() => Linking.openSettings()}>
              <Text style={styles.warn}>
                {t('profile.notifDenied')} {t('profile.openSettings')} ›
              </Text>
            </Pressable>
          )}
          {p.notif_enabled && (
            <>
              <Text style={styles.label}>{t('profile.notifSlot')}</Text>
              <View style={styles.chips}>
                {(['morning', 'noon', 'evening'] as NotifSlot[]).map((s) => (
                  <Chip key={s} label={t(`ob.ob9.${s}`)} selected={p.notif_slot === s} onPress={() => patch({ notif_slot: s })} />
                ))}
              </View>
              {isCycle && (
                <>
                  <Text style={styles.label}>{t('profile.notifLead')}</Text>
                  <View style={styles.chips}>
                    {[1, 2, 3].map((n) => (
                      <Chip key={n} label={t('profile.lead', { n })} selected={p.notif_lead_days === n} onPress={() => patch({ notif_lead_days: n })} />
                    ))}
                  </View>
                </>
              )}
              <Pressable accessibilityRole="link" onPress={() => router.push('/settings/notifications')}>
                <Text style={styles.linkRow}>{t('notifSettings.open')} ›</Text>
              </Pressable>
            </>
          )}
        </Section>

        {isCycle && (
          <Section title={t('display.section')}>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{t('display.chance')}</Text>
                <Text style={styles.hint}>{t('display.chanceHint')}</Text>
              </View>
              <Switch
                value={showFertilityChance(p)}
                onValueChange={(v) => patch({ show_fertility_chance: v })}
                trackColor={{ true: palette.violet600, false: palette.ink200 }}
                thumbColor={palette.white}
                accessibilityLabel={t('display.chance')}
              />
            </View>
          </Section>
        )}

        {lockOk && (
          <Section title={t('appLock.section')}>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{t('appLock.toggle')}</Text>
                <Text style={styles.hint}>{t('appLock.hint')}</Text>
              </View>
              <Switch
                value={lockOn}
                onValueChange={(v) => void setAppLock(v, t('appLock.prompt'), t('common.cancel'))}
                trackColor={{ true: palette.violet600, false: palette.ink200 }}
                thumbColor={palette.white}
                accessibilityLabel={t('appLock.toggle')}
              />
            </View>
          </Section>
        )}

        <Section title={t('profile.language')}>
          <View style={styles.chips}>
            {(['tr', 'en'] as const).map((l) => (
              <Chip key={l} label={t(`profile.${l}`)} selected={i18n.language === l} onPress={() => setLanguage(l)} />
            ))}
          </View>
        </Section>

        {update.isError && <Text style={styles.warn}>{t('profile.error')}</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}
