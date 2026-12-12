import { router } from 'expo-router';
import { useState } from 'react';
import { AdSlot } from '@/features/ads/AdSlot';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useArticles, useArticlesByIds, useReadArticles, useSavedArticles } from '@/features/content/api';
import { useContentPrefs } from '@/features/content/prefs';
import { useProfile } from '@/features/cycle/api';
import type { Mode } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

const CATS = ['cycle', 'pms', 'fertility', 'pregnancy', 'perimenopause', 'relief', 'nutrition', 'exercise', 'mental', 'pcos', 'loss'];

type Tab = 'discover' | 'saved' | 'read';

/** LB1–LB2 makale kütüphanesi: Keşfet / Kaydettiklerim / Okuduklarım + kategori filtresi. */
export default function Articles() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const [cat, setCat] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('discover');
  const locale = i18n.language === 'tr' ? 'tr' : 'en';
  const mode = (profile.data?.mode ?? 'cycle') as Mode;
  const list = useArticles(locale, mode, cat);
  // Yalnızca bu modda içeriği olan kategoriler gösterilir; boş "yakında" ekranı çıkmaz.
  const all = useArticles(locale, mode, null);
  const cats = all.data ? CATS.filter((c) => c === cat || all.data.some((a) => a.category === c)) : CATS;
  const saved = useSavedArticles();
  const read = useReadArticles();
  const ids = [...((tab === 'saved' ? saved.data : read.data) ?? new Set<string>())];
  const byIds = useArticlesByIds(tab === 'discover' ? [] : ids);
  const hidden = useContentPrefs((s) => s.hiddenCats);
  const data = tab === 'discover' ? (list.data ?? []).filter((a) => cat || !hidden.includes(a.category)) : byIds.data ?? [];
  const loading = tab === 'discover' ? list.isLoading : byIds.isLoading && ids.length > 0;
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('articles.title')} />
      <View style={styles.tabs}>
        {(['discover', 'saved', 'read'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} aria-selected={tab === k} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
            <Text style={[styles.tabText, tab === k && styles.tabTextOn]}>
              {t(`articles.tabs.${k}`)}
              {k === 'saved' && saved.data?.size ? ` (${saved.data.size})` : ''}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'discover' && (
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {[null, ...cats].map((c) => (
            <Pressable key={c ?? 'all'} accessibilityRole="tab" accessibilityState={{ selected: cat === c }} aria-selected={cat === c} onPress={() => setCat(c)} style={[styles.chip, cat === c && styles.chipOn]}>
              <Text style={[styles.chipText, cat === c && styles.chipTextOn]}>{c ? t(`articles.cat.${c}`) : t('community.all')}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      )}
      <FlatList
        data={data}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={loading ? <ActivityIndicator color={palette.violet600} /> : <Text style={styles.empty}>{tab === 'discover' ? t('content.empty') : t(`articles.empty.${tab}`)}</Text>}
        renderItem={({ item, index }) => (
          <>
          {index === 3 && tab === 'discover' && <AdSlot placement="article" />}
          <Pressable accessibilityRole="link" style={styles.row} onPress={() => router.push({ pathname: '/article/[id]', params: { id: item.id } })}>
            <Text style={styles.emoji}>{item.cover_emoji ?? '📖'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.title}</Text>
              {item.summary ? <Text style={styles.sub} numberOfLines={2}>{item.summary}</Text> : null}
              <Text style={styles.meta}>
                {t(`articles.cat.${item.category}`, { defaultValue: item.category })}
                {item.read_minutes ? ` · ${t('content.minutes', { n: item.read_minutes })}` : ''}
                {item.approved_by ? ' · ⚕️' : ''}
                {tab === 'discover' && read.data?.has(item.id) ? ` · ✓ ${t('articles.readMark')}` : ''}
              </Text>
            </View>
          </Pressable>
          </>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  tabs: { flexDirection: 'row', marginHorizontal: 15, marginTop: 10, backgroundColor: palette.ink100, borderRadius: 12, padding: 3 },
  tab: { flex: 1, paddingVertical: 7, borderRadius: 10, alignItems: 'center' },
  tabOn: { backgroundColor: palette.white },
  tabText: { fontFamily: fonts.semibold, fontSize: 13.5, color: palette.ink600 },
  tabTextOn: { color: palette.ink800 },
  chips: { paddingHorizontal: 15, paddingVertical: 10, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line },
  chipOn: { backgroundColor: palette.ink800, borderColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  list: { padding: 15, gap: 10 },
  empty: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  row: { flexDirection: 'row', gap: 12, backgroundColor: palette.white, borderRadius: 16, padding: 14 },
  emoji: { fontSize: 28 },
  title: { fontFamily: fonts.extrabold, fontSize: 15, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink600, marginTop: 2 },
  meta: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.ink500, marginTop: 4 },
});
