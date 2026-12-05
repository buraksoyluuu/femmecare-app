import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { looksLikePII, useCommunityStatus, useCreatePost, useGroups } from '@/features/community/api';
import { EmergencySheet, handleWriteError, SafetySheet } from '@/features/community/ui';
import { useIsAccount } from '@/features/platform/api';
import { openAccountGate } from '@/lib/gate';
import { fonts, palette } from '@/theme/tokens';

const MAX = 2000;

/** C3 gönderi yaz · CS1 kurallar önce · CS4 konu açma kısıtı · CS5 kişisel bilgi · CS6/CS7/C10 sonuçları. */
export default function Compose() {
  const { t, i18n } = useTranslation();
  const tr = i18n.language === 'tr';
  const params = useLocalSearchParams<{ group?: string }>();
  const account = useIsAccount();
  const status = useCommunityStatus(account);
  const groups = useGroups();
  const create = useCreatePost();
  const [group, setGroup] = useState<string | null>(params.group ?? null);
  const [body, setBody] = useState('');
  const [anon, setAnon] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<null | 'published' | 'pending' | 'medical'>(null);
  const [safety, setSafety] = useState(false);
  const [emergency, setEmergency] = useState(false);

  const g = groups.data?.find((x) => x.id === group);
  const s = status.data;

  useEffect(() => {
    if (!account) {
      router.back();
      openAccountGate('community');
    } else if (s && !s.rules_accepted && s.level < 9) {
      router.replace({ pathname: '/community/rules', params: { next: 'compose', group: group ?? '' } });
    }
  }, [account, s, group]);

  const submit = () => {
    if (!group) return setErr(t('community.pickGroup'));
    setErr(null);
    create.mutate(
      { group, body: body.trim(), anonymous: anon || !!g?.sensitive },
      {
        onSuccess: (r) => {
          if (!r.ok) return setErr(handleWriteError(r, t));
          if (r.code === 'crisis') return setSafety(true);
          if (r.code === 'emergency') setEmergency(true);
          setDone(r.status === 'published' ? 'published' : r.code === 'medical_name' ? 'medical' : 'pending');
        },
        onError: () => setErr(t('community.error')),
      },
    );
  };

  if (done) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.doneEmoji}>{done === 'published' ? '🎉' : '⏳'}</Text>
        <Text style={styles.doneTitle}>{t(`community.done.${done}`)}</Text>
        <Text style={styles.doneBody}>{t(`community.done.${done}Body`)}</Text>
        <Button label={t('common.done')} onPress={() => router.back()} />
        <EmergencySheet visible={emergency} onClose={() => setEmergency(false)} />
      </SafeAreaView>
    );
  }

  // CS4: yeni üye (L1) konu açamaz — yanıt yazabilir.
  const lowLevel = s && s.level < 2;
  const pii = looksLikePII(body);

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} hitSlop={12} onPress={() => router.back()}>
            <Feather name="x" size={20} color={palette.ink600} />
          </Pressable>
          <Text style={styles.title}>{t('community.compose')}</Text>
          <View style={{ width: 20 }} />
        </View>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {lowLevel && (
            <View style={styles.notice}>
              <Text style={styles.noticeTitle}>🌱 {t('community.newMember.title')}</Text>
              <Text style={styles.noticeBody}>{t('community.newMember.body', { n: Math.max(0, 3 - (s?.approved_count ?? 0)) })}</Text>
            </View>
          )}
          <Text style={styles.label}>{t('community.group')}</Text>
          <View style={styles.groups}>
            {groups.data?.map((x) => (
              <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ selected: group === x.id }} aria-selected={group === x.id} onPress={() => setGroup(x.id)} style={[styles.chip, group === x.id && styles.chipOn]}>
                <Text style={[styles.chipText, group === x.id && styles.chipTextOn]}>
                  {x.emoji} {tr ? x.title_tr : x.title_en}
                </Text>
              </Pressable>
            ))}
          </View>
          {g?.sensitive && <Text style={styles.hint}>🕊️ {t('community.sensitiveHint')}</Text>}
          <TextInput
            value={body}
            onChangeText={setBody}
            placeholder={t('community.placeholder')}
            placeholderTextColor={palette.ink500}
            multiline
            maxLength={MAX}
            style={styles.input}
            accessibilityLabel={t('community.compose')}
            editable={!lowLevel}
          />
          <Text style={styles.counter}>{body.length}/{MAX}</Text>
          {pii && <Text style={styles.warn}>🔒 {t('community.gate.pii')}</Text>}
          <View style={styles.row}>
            <Text style={styles.label}>{t('community.postAnonymously')}</Text>
            <Switch value={anon || !!g?.sensitive} disabled={!!g?.sensitive} onValueChange={setAnon} />
          </View>
          <Text style={styles.hint}>{t('community.rulesShort')}</Text>
          {err && <Text style={styles.error}>{err}</Text>}
        </ScrollView>
        <View style={styles.footer}>
          <Button label={t('community.publish')} onPress={submit} loading={create.isPending} disabled={!!lowLevel || body.trim().length < 10 || pii || !group} />
        </View>
      </KeyboardAvoidingView>
      <SafetySheet
        visible={safety}
        onClose={() => {
          setSafety(false);
          router.back();
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  center: { alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: palette.white },
  title: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800 },
  body: { padding: 15, gap: 12 },
  label: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.ink800 },
  groups: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line },
  chipOn: { backgroundColor: palette.ink800, borderColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  input: { backgroundColor: palette.white, borderRadius: 16, padding: 14, minHeight: 180, textAlignVertical: 'top', fontFamily: fonts.medium, fontSize: 14, color: palette.ink800 },
  counter: { fontFamily: fonts.medium, fontSize: 11, color: palette.ink500, textAlign: 'right' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hint: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 16, color: palette.ink500 },
  warn: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.red600 },
  error: { fontFamily: fonts.semibold, fontSize: 12, color: palette.red600 },
  notice: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12, gap: 4 },
  noticeTitle: { fontFamily: fonts.bold, fontSize: 12.5, color: palette.violet600 },
  noticeBody: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 16, color: palette.ink700 },
  footer: { padding: 15, backgroundColor: palette.white },
  doneEmoji: { fontSize: 44 },
  doneTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800, textAlign: 'center' },
  doneBody: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600, textAlign: 'center', marginBottom: 10 },
});
