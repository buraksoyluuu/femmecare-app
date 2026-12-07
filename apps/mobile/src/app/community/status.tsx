import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { useAppeal, useBlockCount, useCommunityStatus, useUnblockAll } from '@/features/community/api';
import { useIsAccount } from '@/features/platform/api';
import { openAccountGate } from '@/lib/gate';
import { supabase } from '@/lib/supabase';
import { fonts, palette } from '@/theme/tokens';

/** Güven seviyem + CS8 yaptırım ve itiraz. */
export default function CommunityStatusScreen() {
  const { t, i18n } = useTranslation();
  const account = useIsAccount();
  const status = useCommunityStatus(account);
  const appeal = useAppeal();
  const blocks = useBlockCount(account);
  const unblock = useUnblockAll();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const s = status.data;

  useEffect(() => {
    if (s?.sanctions.some((x) => !x.seen_at)) void supabase.rpc('mark_sanctions_seen');
  }, [s]);

  const fmt = (d: string) => new Date(d).toLocaleString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Feather name="chevron-left" size={22} color={palette.ink700} onPress={() => router.back()} accessibilityLabel={t('common.back')} />
        <Text style={styles.title}>{t('community.status')}</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {!account ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t('community.levels.l0')}</Text>
            <Text style={styles.text}>{t('community.levels.l0Body')}</Text>
            <Button label={t('community.createAccount')} onPress={() => openAccountGate('community')} />
          </View>
        ) : s ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                {s.alias ? `@${s.alias} · ` : ''}
                {t(`community.levels.l${Math.min(s.level, 9)}`)}
              </Text>
              <Text style={styles.text}>{t(`community.levels.l${Math.min(s.level, 9)}Body`)}</Text>
              {s.level === 1 && <Text style={styles.text}>{t('community.levels.next', { n: Math.max(0, 3 - s.approved_count) })}</Text>}
              {!s.rules_accepted && s.level < 9 && <Button label={t('community.rules.title')} onPress={() => router.push('/community/rules')} />}
            </View>
            {(s.banned || (s.muted_until && new Date(s.muted_until) > new Date())) && (
              <View style={[styles.card, styles.alert]}>
                <Text style={styles.cardTitle}>⛔ {s.banned ? t('community.sanction.banned') : t('community.sanction.muted', { until: fmt(s.muted_until!) })}</Text>
                <Text style={styles.text}>{t('community.sanction.readOnly')}</Text>
              </View>
            )}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>🚫 {t('community.blocksTitle')}</Text>
              <Text style={styles.text}>{t('community.blocksBody', { n: blocks.data ?? 0 })}</Text>
              {(blocks.data ?? 0) > 0 && (
                <Button label={t('community.unblockAll')} kind="light" loading={unblock.isPending} onPress={() => unblock.mutate()} />
              )}
            </View>
            {s.sanctions.map((x) => (
              <View key={x.id} style={styles.card}>
                <Text style={styles.cardTitle}>{t(`community.sanction.l${x.level}`)} · {fmt(x.created_at)}</Text>
                <Text style={styles.text}>{x.reason}</Text>
                {x.appeal_status === 'none' ? (
                  <>
                    <TextInput
                      value={draft[x.id] ?? ''}
                      onChangeText={(v) => setDraft((d) => ({ ...d, [x.id]: v }))}
                      placeholder={t('community.sanction.appealPlaceholder')}
                      placeholderTextColor={palette.ink500}
                      multiline
                      maxLength={1000}
                      style={styles.input}
                    />
                    <Button
                      label={t('community.sanction.appeal')}
                      kind="light"
                      disabled={(draft[x.id] ?? '').trim().length < 10}
                      loading={appeal.isPending}
                      onPress={() => appeal.mutate({ id: x.id, text: draft[x.id].trim() })}
                    />
                  </>
                ) : (
                  <Text style={styles.badge}>{t(`community.sanction.appeal_${x.appeal_status}`)}</Text>
                )}
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: palette.white },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  body: { padding: 15, gap: 12 },
  card: { backgroundColor: palette.white, borderRadius: 18, padding: 16, gap: 8 },
  alert: { backgroundColor: palette.rose100 },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.ink800 },
  text: { fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 18, color: palette.ink600 },
  input: { backgroundColor: palette.sand, borderRadius: 12, padding: 10, minHeight: 70, fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink800 },
  badge: { fontFamily: fonts.bold, fontSize: 11.5, color: palette.violet600 },
});
