import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { track } from '@/features/analytics';
import { useCommunityStatus, useUpdateAlias } from '@/features/community/api';
import { useProfile } from '@/features/cycle/api';
import { validateName } from '@/features/onboarding/model';
import { useUpdateProfile } from '@/features/profile/api';
import { profileStyles as ps, Section } from '@/features/profile/ui';
import { AVATAR_EMOJIS, UserAvatar } from '@/features/profile/UserAvatar';
import { fonts, palette, radius } from '@/theme/tokens';

type Tab = 'emoji' | 'luna' | 'initial';
const ALIAS_RE = /^[\p{L}\p{N}_.]{3,20}$/u;

/** B-52: Profili düzenle — ad, avatar (Emoji · Luna · Baş harf), topluluk takma adı. */
export default function ProfileEditScreen() {
  const profile = useProfile();
  const status = useCommunityStatus();
  if (!profile.data || status.isLoading) {
    return (
      <SafeAreaView style={ps.screen}>
        <ActivityIndicator style={{ marginTop: 40 }} color={palette.violet600} />
      </SafeAreaView>
    );
  }
  return <ProfileEditForm p={profile.data} alias0={status.data?.alias ?? ''} member={!!status.data?.rules_accepted && !!status.data?.alias} />;
}

function ProfileEditForm({ p, alias0, member }: { p: NonNullable<ReturnType<typeof useProfile>['data']>; alias0: string; member: boolean }) {
  const { t } = useTranslation();
  const update = useUpdateProfile();
  const updateAlias = useUpdateAlias();

  const [name, setName] = useState(p.display_name ?? '');
  const [avatar, setAvatar] = useState<string | null>(p.avatar ?? null);
  const [tab, setTab] = useState<Tab>(p.avatar === 'luna' ? 'luna' : p.avatar ? 'emoji' : 'initial');
  const [alias, setAlias] = useState(alias0);
  const [birth, setBirth] = useState(p.birth_year ? String(p.birth_year) : '');
  const [msg, setMsg] = useState<string | null>(null);


  const nameOk = name.trim() === '' || validateName(name).ok;
  const aliasChanged = member && alias.trim() !== alias0;
  const aliasOk = !aliasChanged || ALIAS_RE.test(alias.trim());

  const save = async () => {
    setMsg(null);
    try {
      const by = Number(birth);
      await update.mutateAsync({ display_name: name.trim() || null, avatar, birth_year: by >= 1940 && by <= new Date().getFullYear() - 13 ? by : null });
      if (aliasChanged) {
        const r = await updateAlias.mutateAsync(alias);
        if (!r.ok) {
          setMsg(t(`profileEdit.aliasErr.${r.code ?? 'invalid'}`));
          return;
        }
      }
      track('profile_edited', { kind: avatar === 'luna' ? 'luna' : avatar ? 'emoji' : 'initial' });
      router.back();
    } catch {
      setMsg(t('profileEdit.error'));
    }
  };

  return (
    <SafeAreaView style={ps.screen}>
      <ScreenHeader title={t('profileEdit.title')} />
      <ScrollView contentContainerStyle={ps.body} keyboardShouldPersistTaps="handled">
        <View style={s.preview}>
          <UserAvatar avatar={avatar} name={name || p.display_name} size={88} />
        </View>
        <View style={s.tabs} accessibilityRole="tablist">
          {(['emoji', 'luna', 'initial'] as Tab[]).map((k) => (
            <Pressable
              key={k}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === k }}
              onPress={() => {
                setTab(k);
                if (k === 'luna') setAvatar('luna');
                if (k === 'initial') setAvatar(null);
                if (k === 'emoji' && (!avatar || avatar === 'luna')) setAvatar(AVATAR_EMOJIS[0]);
              }}
              style={[s.tab, tab === k && s.tabOn]}
            >
              <Text style={[s.tabText, tab === k && s.tabTextOn]}>{t(`profileEdit.tab.${k}`)}</Text>
            </Pressable>
          ))}
        </View>
        {tab === 'emoji' && (
          <View style={s.grid}>
            {AVATAR_EMOJIS.map((e) => (
              <Pressable key={e} accessibilityRole="button" accessibilityLabel={e} onPress={() => setAvatar(e)} style={[s.cell, avatar === e && s.cellOn]}>
                <Text style={s.emoji}>{e}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {tab === 'luna' && <Text style={s.hint}>{t('profileEdit.lunaHint')}</Text>}

        <Section title={t('profileEdit.name')}>
          <TextInput value={name} onChangeText={setName} maxLength={40} placeholder={t('ob.ob3.placeholder')} placeholderTextColor={palette.ink500} style={s.input} />
          {!nameOk && <Text style={s.err}>{t('profileEdit.nameErr')}</Text>}
        </Section>

        <Section title={t('ob.ob3.birthYear')}>
          <TextInput value={birth} onChangeText={(v) => setBirth(v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" maxLength={4} placeholder="1995" placeholderTextColor={palette.ink500} style={s.input} />
          <Text style={s.hint}>{t('ob.ob3.birthYearHint')}</Text>
        </Section>

        <Section title={t('profileEdit.alias')}>
          {member ? (
            <>
              <TextInput value={alias} onChangeText={setAlias} autoCapitalize="none" autoCorrect={false} maxLength={20} style={s.input} />
              <Text style={s.hint}>{t('profileEdit.aliasHint')}</Text>
              {!aliasOk && <Text style={s.err}>{t('profileEdit.aliasErr.invalid')}</Text>}
            </>
          ) : (
            <Text style={s.hint}>{t('profileEdit.aliasNone')}</Text>
          )}
        </Section>

        {msg && <Text style={[s.err, { paddingHorizontal: 4 }]}>{msg}</Text>}
        <Button label={t('profileEdit.save')} loading={update.isPending || updateAlias.isPending} disabled={!nameOk || !aliasOk} onPress={save} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  preview: { alignItems: 'center', paddingVertical: 8 },
  tabs: { flexDirection: 'row', backgroundColor: palette.white, borderRadius: 22, padding: 4, gap: 4 },
  tab: { flex: 1, height: 44, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: palette.violet600 },
  tabText: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink700 },
  tabTextOn: { color: palette.white },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  cell: { width: 52, height: 52, borderRadius: 26, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'transparent' },
  cellOn: { borderColor: palette.violet600, backgroundColor: palette.violet50 },
  emoji: { fontSize: 26 },
  input: { backgroundColor: palette.white, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontFamily: fonts.semibold, fontSize: 15.5, color: palette.ink800, marginHorizontal: 12, marginVertical: 8 },
  hint: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: palette.ink500, paddingHorizontal: 14, paddingBottom: 8 },
  err: { fontFamily: fonts.semibold, fontSize: 13, color: '#C0392B', paddingHorizontal: 14, paddingBottom: 6 },
});
