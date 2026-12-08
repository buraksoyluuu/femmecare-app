import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { useAcceptRules } from '@/features/community/api';
import { fonts, palette } from '@/theme/tokens';

const RULES = ['kind', 'noMedical', 'privacy', 'noAds', 'crisis', 'report'] as const;

/** CS1 kural onayı (bir kez) + takma ad. Kurallar yazmadan ÖNCE gösterilir. ⚖️ metin hukuk onaylı olmalı. */
export default function Rules() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ next?: string; group?: string }>();
  const accept = useAcceptRules();
  const [alias, setAlias] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const valid = /^[\p{L}\p{N}_.]{3,20}$/u.test(alias);

  const submit = () =>
    accept.mutate(alias, {
      onSuccess: (r) => {
        if (!r.ok) return setErr(t(`community.rules.${r.code ?? 'error'}`));
        if (params.next === 'compose') router.replace({ pathname: '/community/compose', params: params.group ? { group: params.group } : {} });
        else router.back();
      },
      onError: () => setErr(t('community.error')),
    });

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text style={styles.title} accessibilityRole="header">
          🛡️ {t('community.rules.title')}
        </Text>
        <Text style={styles.sub}>{t('community.rules.sub')}</Text>
        {RULES.map((r, i) => (
          <View key={r} style={styles.rule}>
            <Text style={styles.num}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.ruleTitle}>{t(`community.rules.${r}`)}</Text>
              <Text style={styles.ruleBody}>{t(`community.rules.${r}Body`)}</Text>
            </View>
          </View>
        ))}
        <Text style={styles.label}>{t('community.rules.alias')}</Text>
        <TextInput
          value={alias}
          onChangeText={(v) => setAlias(v.replace(/\s/g, ''))}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          placeholder="ör. ay_isigi"
          placeholderTextColor={palette.ink500}
          style={styles.input}
          accessibilityLabel={t('community.rules.alias')}
        />
        <Text style={styles.hint}>{t('community.rules.aliasHint')}</Text>
        {err && <Text style={styles.error}>{err}</Text>}
      </ScrollView>
      <View style={styles.footer}>
        <Button label={t('community.rules.accept')} onPress={submit} disabled={!valid} loading={accept.isPending} />
        <Button label={t('common.cancel')} kind="ghost" onPress={() => router.back()} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 20, gap: 12 },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 14, color: palette.ink600 },
  rule: { flexDirection: 'row', gap: 12, backgroundColor: palette.white, borderRadius: 14, padding: 12 },
  num: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.rose500, width: 18 },
  ruleTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: palette.ink800 },
  ruleBody: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: palette.ink600 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: palette.ink800, marginTop: 8 },
  input: { backgroundColor: palette.white, borderRadius: 14, height: 46, paddingHorizontal: 14, fontFamily: fonts.semibold, fontSize: 14, color: palette.ink800 },
  hint: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink500 },
  error: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.red600 },
  footer: { padding: 15, gap: 6, backgroundColor: palette.white },
});
