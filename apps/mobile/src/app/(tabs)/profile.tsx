import { features } from '@/config/features';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { showAdPrivacyOptions } from '@/features/ads/sdk';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAnalyticsEnabled } from '@/features/analytics';
import { ANALYTICS_OFF_KEY } from '@/features/analytics/ScreenTracker';

import { Chip } from '@/components/fc/Chip';
import { useProfile } from '@/features/cycle/api';
import { Dialog, shadow } from '@/features/cycle/components';
import { DateField } from '@/features/onboarding/DateField';
import { addDays, LIMITS, toISODate, type Mode, type Regularity } from '@/features/onboarding/model';
import { OptionCard, Stepper } from '@/features/onboarding/ui';
import { useIsPro } from '@/features/platform/api';
import { manageSubscriptions } from '@/features/pro/purchases';
import { useDeleteAccount, useUpdateProfile, type ProfilePatch } from '@/features/profile/api';
import { isAnonymous, signOut } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';
import { fonts, palette, radius } from '@/theme/tokens';
import type { NotifSlot } from '@/types/database';
import { useBirthRecord } from '@/features/tools/birth';

const MODES: { mode: Mode; emoji: string }[] = [
  { mode: 'cycle', emoji: '🌸' },
  { mode: 'ttc', emoji: '💜' },
  { mode: 'pregnancy', emoji: '🤰' },
  { mode: 'perimenopause', emoji: '🔥' },
];

async function manage() {
  const url = await manageSubscriptions().catch(() => null);
  if (url) Linking.openURL(url);
  else Linking.openURL(Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions');
}

export default function ProfileScreen() {
  const birth = useBirthRecord();
  const { t, i18n } = useTranslation();
  const { session } = useAuth();
  const profile = useProfile();
  const update = useUpdateProfile();
  const del = useDeleteAccount();
  const guest = isAnonymous(session);
  const pro = useIsPro();
  const today = new Date();

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [pendingMode, setPendingMode] = useState<Mode | null>(null);
  const [lmp, setLmp] = useState<Date | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [analyticsOn, setAnalyticsOn] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem(ANALYTICS_OFF_KEY)
      .then((v) => setAnalyticsOn(v !== '1'))
      .catch(() => undefined);
  }, []);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [permDenied, setPermDenied] = useState(false);

  const p = profile.data;
  if (profile.isLoading || !p) {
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

  const confirmMode = () => {
    if (!pendingMode) return;
    if (pendingMode === 'pregnancy') {
      if (!lmp) return;
      patch({ mode: 'pregnancy', pregnancy_lmp: toISODate(lmp) });
    } else patch({ mode: pendingMode });
    setPendingMode(null);
    setLmp(null);
  };

  const isCycle = p.mode === 'cycle' || p.mode === 'ttc';
  const version = Constants.expoConfig?.version ?? '';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        {/* Kimlik */}
        <View style={styles.idCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(p.display_name?.[0] ?? 'F').toLocaleUpperCase()}</Text>
          </View>
          <View style={styles.flex}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('profile.editName')} onPress={() => setNameDraft(p.display_name ?? '')}>
              <Text style={styles.name}>{p.display_name || t('profile.guest')} ✏️</Text>
            </Pressable>
            <Text style={styles.sub}>{guest ? t('profile.guestSub') : t('profile.signedIn', { email: session?.user.email ?? '' })}</Text>
          </View>
        </View>
        {guest && (
          <View style={styles.row2}>
            <Pressable style={[styles.pill, styles.pillPrimary]} onPress={() => router.push({ pathname: '/auth', params: { mode: 'signup' } })}>
              <Text style={styles.pillPrimaryText}>{t('profile.createAccount')}</Text>
            </Pressable>
            <Pressable style={styles.pill} onPress={() => router.push({ pathname: '/auth', params: { mode: 'signin' } })}>
              <Text style={styles.pillText}>{t('profile.signIn')}</Text>
            </Pressable>
          </View>
        )}

        <Section title={t('profile.mode')}>
          {MODES.map((m) => (
            <OptionCard
              key={m.mode}
              testID={`mode-${m.mode}`}
              emoji={m.emoji}
              title={t(`ob.ob4.${m.mode}.title`)}
              subtitle={t(`ob.ob4.${m.mode}.sub`)}
              selected={p.mode === m.mode}
              onPress={() => p.mode !== m.mode && setPendingMode(m.mode)}
            />
          ))}
        </Section>

        <Section title={t('profile.me')}>
          <Row label={`✨ ${pro ? t('profile.proActive') : t('profile.getPro')}`} onPress={() => (pro ? manage() : router.push({ pathname: '/paywall', params: { trigger: 'profile' } }))} />
          <Row label={`🙂 ${t('avatar.title')}`} onPress={() => router.push('/avatar')} />
          <Row label={`💞 ${t('partner.title')}`} onPress={() => router.push('/partner')} />
          <Row label={`🏅 ${t('rewards.title')}`} onPress={() => router.push('/rewards')} />
          {birth.data && <Row label={`🖼️ ${t('tools.journeyPoster.title')}`} onPress={() => router.push('/tools/poster')} />}
          <Row label={`📊 ${t(p.mode === 'perimenopause' ? 'report.titlePeri' : 'report.title')}`} onPress={() => router.push('/report')} />
          {features.expert && <Row label={`👩‍⚕️ ${t('expert.title')}`} onPress={() => router.push('/expert')} />}
          <Row label={`🛡️ ${t('community.status')}`} onPress={() => router.push('/community/status')} />
          <Row label={`💗 ${t('donate.title')}`} onPress={() => router.push('/donate')} />
        </Section>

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

        <Section title={t('profile.language')}>
          <View style={styles.chips}>
            {(['tr', 'en'] as const).map((l) => (
              <Chip key={l} label={t(`profile.${l}`)} selected={i18n.language === l} onPress={() => setLanguage(l)} />
            ))}
          </View>
        </Section>

        <Section title={t('profile.legal')}>
          <Row label={t('profile.kvkk')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'kvkk' } })} />
          <Row label={t('profile.health')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'health' } })} />
          <Row label={t('legal.privacy')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })} />
          <Row label={t('legal.terms')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })} />
          {Platform.OS !== 'web' && <Row label={t('legal.adPrivacy')} onPress={() => void showAdPrivacyOptions()} />}
          {Platform.OS !== 'web' && (
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>{t('legal.analytics')}</Text>
                <Text style={styles.warn}>{t('legal.analyticsHint')}</Text>
              </View>
              <Switch
                value={analyticsOn}
                onValueChange={(v) => {
                  setAnalyticsOn(v);
                  setAnalyticsEnabled(v);
                  AsyncStorage.setItem(ANALYTICS_OFF_KEY, v ? '0' : '1').catch(() => undefined);
                }}
                trackColor={{ true: palette.violet600, false: palette.ink200 }}
                thumbColor={palette.white}
                accessibilityLabel={t('legal.analytics')}
              />
            </View>
          )}
          <Text style={styles.sub}>{t('profile.medicalBody')}</Text>
        </Section>

        <Section title={t('profile.account')}>
          <Row label={`🛡️ ${t('myData.title')}`} onPress={() => router.push('/settings/data')} />
          {!guest && <Row label={t('profile.signOut')} onPress={() => setConfirmSignOut(true)} />}
          <Row label={t('profile.delete')} danger onPress={() => setConfirmDelete(true)} />
        </Section>

        {update.isError && <Text style={styles.warn}>{t('profile.error')}</Text>}
        <Text style={styles.version}>{t('profile.version', { v: version })}</Text>
      </ScrollView>

      {/* İsim */}
      <Dialog
        visible={nameDraft !== null}
        icon="✏️"
        iconBg={palette.violet50}
        title={t('profile.nameTitle')}
        body=""
        actions={[
          {
            label: t('profile.save'),
            kind: 'primary',
            onPress: () => {
              patch({ display_name: nameDraft?.trim() ? nameDraft.trim().slice(0, LIMITS.name.max) : null });
              setNameDraft(null);
            },
          },
          { label: t('profile.cancel'), kind: 'ghost', onPress: () => setNameDraft(null) },
        ]}
      >
        <TextInput
          value={nameDraft ?? ''}
          onChangeText={setNameDraft}
          maxLength={LIMITS.name.max}
          autoFocus
          style={styles.input}
          placeholder={t('ob.ob3.placeholder')}
          placeholderTextColor={palette.ink500}
        />
      </Dialog>

      {/* Mod değişikliği */}
      <Dialog
        visible={pendingMode !== null}
        icon="🔄"
        iconBg={palette.violet50}
        title={t('profile.modeChangeTitle')}
        body={pendingMode === 'pregnancy' ? t('profile.lmpBody') : t('profile.modeChangeBody')}
        actions={[
          { label: t('profile.modeChangeOk'), kind: pendingMode === 'pregnancy' && !lmp ? 'light' : 'primary', onPress: confirmMode },
          {
            label: t('profile.cancel'),
            kind: 'ghost',
            onPress: () => {
              setPendingMode(null);
              setLmp(null);
            },
          },
        ]}
      >
        {pendingMode === 'pregnancy' && (
          <DateField
            value={lmp}
            maximumDate={today}
            minimumDate={addDays(today, -LIMITS.lmpMaxWeeksBack * 7)}
            placeholder={t('profile.lmpTitle')}
            onChange={setLmp}
          />
        )}
      </Dialog>

      <Dialog
        visible={confirmSignOut}
        icon="👋"
        iconBg={palette.violet50}
        title={t('profile.signOut')}
        body={t('profile.signOutBody')}
        actions={[
          {
            label: t('profile.signOut'),
            kind: 'primary',
            onPress: async () => {
              setConfirmSignOut(false);
              await signOut();
              router.replace('/');
            },
          },
          { label: t('profile.cancel'), kind: 'ghost', onPress: () => setConfirmSignOut(false) },
        ]}
      />

      <Dialog
        visible={confirmDelete}
        icon="⚠️"
        iconBg={palette.rose100}
        title={t('profile.deleteTitle')}
        body={guest ? t('profile.deleteGuestBody') : t('profile.deleteBody')}
        actions={[
          {
            label: t('profile.deleteOk'),
            kind: 'danger',
            onPress: () =>
              del.mutate(undefined, {
                onSuccess: () => {
                  setConfirmDelete(false);
                  router.replace('/');
                },
              }),
          },
          { label: t('profile.cancel'), kind: 'ghost', onPress: () => setConfirmDelete(false) },
        ]}
      />
    </SafeAreaView>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </Text>
      {hint ? <Text style={styles.sub}>{hint}</Text> : null}
      {children}
    </View>
  );
}

function Row({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.rowItem}>
      <Text style={[styles.rowText, danger && styles.danger]}>{label}</Text>
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  linkRow: { fontFamily: fonts.bold, fontSize: 13, color: palette.violet600, paddingVertical: 6 },
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.sand },
  body: { padding: 15, gap: 14, paddingBottom: 40 },
  flex: { flex: 1 },
  idCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.white, borderRadius: 20, padding: 16, ...shadow },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: palette.rose500, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.white },
  name: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500 },
  row2: { flexDirection: 'row', gap: 10 },
  pill: { flex: 1, height: 42, borderRadius: radius.md, borderWidth: 1.5, borderColor: palette.ink200, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.white },
  pillText: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.ink800 },
  pillPrimary: { backgroundColor: palette.rose500, borderColor: palette.rose500 },
  pillPrimaryText: { fontFamily: fonts.extrabold, fontSize: 12, color: palette.white },
  section: { backgroundColor: palette.white, borderRadius: 20, padding: 14, gap: 10, ...shadow },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.ink800 },
  label: { fontFamily: fonts.bold, fontSize: 12, color: palette.ink800 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  warn: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.red600 },
  rowItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  rowText: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink800 },
  danger: { color: palette.red600 },
  chev: { fontFamily: fonts.bold, fontSize: 16, color: palette.ink400 },
  input: {
    alignSelf: 'stretch',
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palette.line,
    paddingHorizontal: 12,
    fontFamily: fonts.bold,
    fontSize: 15,
    color: palette.ink800,
  },
  version: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500, textAlign: 'center' },
});
