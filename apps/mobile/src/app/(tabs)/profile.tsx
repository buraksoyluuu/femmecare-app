import { features } from '@/config/features';
import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { usePeriods, useProfile } from '@/features/cycle/api';
import { Dialog } from '@/features/cycle/components';
import { DateField } from '@/features/onboarding/DateField';
import { addDays, LIMITS, toISODate, type Mode } from '@/features/onboarding/model';
import { OptionCard } from '@/features/onboarding/ui';
import { useIsPro } from '@/features/platform/api';
import { manageSubscriptions } from '@/features/pro/purchases';
import { useDeleteAccount, useUpdateProfile, type ProfilePatch } from '@/features/profile/api';
import { supabase } from '@/lib/supabase';
import { inviteFriends } from '@/features/invite/share';
import { PregnancyDateForm } from '@/features/pregnancy/PregnancyDateForm';
import { UserAvatar } from '@/features/profile/UserAvatar';
import { PrivacyCard } from '@/features/profile/PrivacyCard';
import { profileStyles as styles, Row, Section } from '@/features/profile/ui';
import { isAnonymous, signOut } from '@/lib/auth';
import { useAuth } from '@/providers/AuthProvider';
import { palette } from '@/theme/tokens';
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
  const { t } = useTranslation();
  const { session } = useAuth();
  const profile = useProfile();
  const update = useUpdateProfile();
  const del = useDeleteAccount();
  const guest = isAnonymous(session);
  const pro = useIsPro();
  const today = new Date();

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [pendingMode, setPendingMode] = useState<Mode | null>(null);
  const [lmp, setLmp] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [modesOpen, setModesOpen] = useState(false);
  const periods = usePeriods();
  const lastPeriod = [...(periods.data ?? [])].map((x) => x.start).sort().pop() ?? null;

  // B-24: uzman/admin için gelen kutusu girişi (rol sunucuda doğrulanır).
  const staffRole = useQuery({
    queryKey: ['my-staff-role', session?.user.id],
    enabled: !!session && !guest,
    queryFn: async () => {
      const { data } = await supabase.rpc('my_staff_role' as never);
      return (data as string | null) ?? null;
    },
  });

  const p = profile.data;
  if (profile.isLoading || !p) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={palette.violet600} />
      </View>
    );
  }

  const patch = (body: ProfilePatch) => update.mutate(body);

  const confirmMode = () => {
    if (!pendingMode) return;
    if (pendingMode === 'pregnancy') {
      if (!lmp) return;
      patch({ mode: 'pregnancy', pregnancy_lmp: lmp });
    } else patch({ mode: pendingMode });
    setPendingMode(null);
    setLmp(null);
    setModesOpen(false);
  };

  const version = Constants.expoConfig?.version ?? '';

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.body}>
        {/* Kimlik */}
        <View style={styles.idCard}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('profileEdit.open')} onPress={() => router.push('/settings/profile-edit')}>
            <UserAvatar avatar={p.avatar} name={p.display_name} />
          </Pressable>
          <View style={styles.flex}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('profile.editName')} onPress={() => router.push('/settings/profile-edit')}>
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
          {/* B-40: mod listesi varsayılan kapalı; mevcut mod tek satır. */}
          {!modesOpen ? (
            <Pressable accessibilityRole="button" onPress={() => setModesOpen(true)} style={styles.rowItem}>
              <Text style={styles.rowText}>
                {MODES.find((m) => m.mode === p.mode)?.emoji} {t(`ob.ob4.${p.mode}.title`)}
              </Text>
              <Text style={styles.linkRow}>{t('profile.change')} ›</Text>
            </Pressable>
          ) : (
            MODES.map((m) => (
              <OptionCard
                key={m.mode}
                testID={`mode-${m.mode}`}
                emoji={m.emoji}
                title={t(`ob.ob4.${m.mode}.title`)}
                subtitle={t(`ob.ob4.${m.mode}.sub`)}
                selected={p.mode === m.mode}
                onPress={() => (p.mode !== m.mode ? setPendingMode(m.mode) : setModesOpen(false))}
              />
            ))
          )}
        </Section>

        <Section title={t('profile.me')}>
          <Row label={`✨ ${pro ? t('profile.proActive') : t('profile.getPro')}`} onPress={() => (pro ? manage() : router.push({ pathname: '/paywall', params: { trigger: 'profile' } }))} />
          <Row label={`🙂 ${t('avatar.title')}`} onPress={() => router.push('/avatar')} />
          {features.partner && <Row label={`💞 ${t('partner.title')}`} onPress={() => router.push('/partner')} />}
          <Row label={t('invite.title')} onPress={() => inviteFriends(t, 'profile')} />
          <Row label={`🏅 ${t('rewards.title')}`} onPress={() => router.push('/rewards')} />
          {birth.data && <Row label={`🖼️ ${t('tools.journeyPoster.title')}`} onPress={() => router.push('/tools/poster')} />}
          {p.mode !== 'pregnancy' && <Row label={`📊 ${t(p.mode === 'perimenopause' ? 'report.titlePeri' : 'report.title')}`} onPress={() => router.push('/report')} />}
          {features.expert && <Row label={`👩‍⚕️ ${t('expert.title')}`} onPress={() => router.push('/expert')} />}
          {staffRole.data === 'expert' || staffRole.data === 'admin' ? <Row label={`🩺 ${t('expertInbox.open')}`} onPress={() => router.push('/expert-inbox')} /> : null}
          <Row label={`🛡️ ${t('community.status')}`} onPress={() => router.push('/community/status')} />
          <Row label={`💗 ${t('donate.title')}`} onPress={() => router.push('/donate')} />
        </Section>

        <PrivacyCard />
        <Section title={t('profile.more')}>
          <Row label={`⚙️ ${t('profile.settings')}`} onPress={() => router.push('/settings')} />
          <Row label={`⚖️ ${t('profile.legalPrivacy')}`} onPress={() => router.push('/settings/legal')} />
          <Row label={`💬 ${t('profile.help')}`} onPress={() => router.push('/settings/help')} />
        </Section>

        <Section title={t('profile.account')}>
          <Row label={`🛡️ ${t('myData.title')}`} onPress={() => router.push('/settings/data')} />
          {!guest && <Row label={t('profile.signOut')} onPress={() => setConfirmSignOut(true)} />}
          <Row label={t('profile.delete')} danger onPress={() => setConfirmDelete(true)} />
        </Section>

        {update.isError && <Text style={styles.warn}>{t('profile.error')}</Text>}
        <Text style={styles.version} onLongPress={() => router.push('/settings/notif-stats')}>{t('profile.version', { v: version })}</Text>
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
        body={pendingMode === 'pregnancy' ? t('profile.lmpBody') : p.mode === 'pregnancy' ? t('profile.leavePregnancy') : t('profile.modeChangeBody')}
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
        {pendingMode === 'pregnancy' && <PregnancyDateForm onChange={setLmp} defaultLmp={lastPeriod} periodStarts={(periods.data ?? []).map((x) => x.start)} />}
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

