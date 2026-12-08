import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/fc/Button';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useDeleteAccount } from '@/features/profile/api';
import { supabase } from '@/lib/supabase';
import { fonts, palette } from '@/theme/tokens';

/** Kategori → sahibi-tek tablolar. Silme RLS ile yalnızca kullanıcının kendi satırlarına uygulanır. */
const CATEGORIES = {
  cycle: ['cycles', 'daily_logs'],
  tools: ['appointments', 'kick_sessions', 'contractions', 'peri_events'],
  luna: ['luna_messages'],
  library: ['article_saves', 'article_reads', 'story_views'],
} as const;
type Cat = keyof typeof CATEGORIES;
const EXPORT_TABLES = ['profiles', ...Object.values(CATEGORIES).flat(), 'expert_questions', 'user_badges', 'group_memberships', 'notification_opens'] as const;

async function counts() {
  const out: Record<Cat, number> = { cycle: 0, tools: 0, luna: 0, library: 0 };
  for (const [cat, tables] of Object.entries(CATEGORIES) as [Cat, readonly string[]][]) {
    for (const t of tables) {
      const { count } = await supabase.from(t as never).select('*', { count: 'exact', head: true });
      out[cat] += count ?? 0;
    }
  }
  return out;
}

/** N1–N3 Verilerim (gizlilik vitrini): ne topladığımızı gör, indir, sil. ⚖️ KVKK md. 11 hakları. */
export default function MyData() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const c = useQuery({ queryKey: ['myData', 'counts'], queryFn: counts });
  const [busy, setBusy] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const del = useDeleteAccount();

  const exportAll = async () => {
    setBusy('export');
    try {
      const dump: Record<string, unknown> = { exported_at: new Date().toISOString() };
      for (const table of EXPORT_TABLES) {
        const { data } = await supabase.from(table as never).select('*');
        dump[table] = data ?? [];
      }
      const file = new File(Paths.cache, `femmecare-verilerim-${Date.now()}.json`);
      file.create({ overwrite: true });
      file.write(JSON.stringify(dump, null, 2));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: t('myData.export') });
    } catch {
      Alert.alert(t('common.error'));
    } finally {
      setBusy(null);
    }
  };

  const remove = (cat: Cat) =>
    Alert.alert(t('myData.deleteTitle', { cat: t(`myData.cat.${cat}.title`) }), t('myData.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('myData.delete'),
        style: 'destructive',
        onPress: async () => {
          setBusy(cat);
          const { data } = await supabase.auth.getSession();
          const uid = data.session?.user.id;
          if (uid) for (const table of CATEGORIES[cat]) await supabase.from(table as never).delete().eq('user_id' as never, uid as never);
          setBusy(null);
          void qc.invalidateQueries();
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('myData.title')} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.hero}>
          <Text style={styles.h1}>{t('myData.heading')}</Text>
          <Text style={styles.sub}>{t('myData.sub')}</Text>
          <Text style={styles.badge}>🛡️ {t('myData.noThirdParty')}</Text>
        </View>
        {(Object.keys(CATEGORIES) as Cat[]).map((cat) => (
          <View key={cat} style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{t(`myData.cat.${cat}.title`)}</Text>
                <Text style={styles.cardSub}>{t(`myData.cat.${cat}.sub`)}</Text>
              </View>
              <Text style={styles.count}>{c.data ? t('myData.records', { count: c.data[cat] }) : '…'}</Text>
            </View>
            <Button kind="ghost" label={t('myData.deleteCat')} onPress={() => remove(cat)} loading={busy === cat} disabled={!c.data?.[cat]} />
          </View>
        ))}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('myData.partnerTitle')}</Text>
          <Text style={styles.cardSub}>{t('myData.partnerSub')}</Text>
          <Button kind="ghost" label={t('myData.partnerManage')} onPress={() => router.push('/partner')} />
        </View>
        <View style={styles.retention}>
          <Text style={styles.section}>{t('myData.retentionTitle')}</Text>
          <Text style={styles.cardSub}>{t('myData.retention')}</Text>
        </View>
        <Button label={t('myData.export')} onPress={exportAll} loading={busy === 'export'} />
        <Button kind="danger" label={t('myData.deleteAccount')} onPress={() => setConfirm(true)} />
      </ScrollView>

      {/* N3 hesap silme onayı */}
      <Modal visible={confirm} transparent animationType="slide" onRequestClose={() => setConfirm(false)}>
        <Pressable style={styles.backdrop} onPress={() => setConfirm(false)} />
        <View style={styles.sheet}>
          <Text style={styles.h1}>{t('myData.n3.title')}</Text>
          <Text style={styles.sub}>{t('myData.n3.body')}</Text>
          <Text style={styles.cardSub}>{t('myData.n3.points')}</Text>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: understood }} aria-checked={understood} onPress={() => setUnderstood((u) => !u)} style={styles.check}>
            <Text style={styles.checkBox}>{understood ? '☑︎' : '☐'}</Text>
            <Text style={[styles.cardSub, { flex: 1 }]}>{t('myData.n3.understood')}</Text>
          </Pressable>
          <Button
            kind="danger"
            label={t('myData.n3.confirm')}
            disabled={!understood}
            loading={del.isPending}
            onPress={() => del.mutate(undefined, { onSuccess: () => router.replace('/') })}
          />
          <Button kind="ghost" label={t('common.cancel')} onPress={() => setConfirm(false)} />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  body: { padding: 15, gap: 10, paddingBottom: 40 },
  hero: { backgroundColor: palette.white, borderRadius: 20, padding: 16, gap: 6 },
  h1: { fontFamily: fonts.extrabold, fontSize: 17, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 12.5, color: palette.ink600 },
  badge: { fontFamily: fonts.semibold, fontSize: 12, color: palette.violet600, marginTop: 4 },
  card: { backgroundColor: palette.white, borderRadius: 16, padding: 14, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: palette.ink800 },
  cardSub: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 17, color: palette.ink500 },
  count: { fontFamily: fonts.bold, fontSize: 12, color: palette.rose700 },
  retention: { backgroundColor: palette.violet50, borderRadius: 16, padding: 14, gap: 4 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: palette.white, padding: 20, gap: 10, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingBottom: 34 },
  check: { flexDirection: 'row', gap: 10, alignItems: 'center', paddingVertical: 6 },
  checkBox: { fontSize: 20, color: palette.rose500 },
  section: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: palette.ink600, textTransform: 'uppercase' },
});
