import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useArticles } from '@/features/content/api';
import { useProfile } from '@/features/cycle/api';
import type { Mode } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

const CATS = ['cycle', 'pms', 'fertility', 'pregnancy', 'perimenopause', 'relief', 'nutrition', 'exercise', 'mental', 'pcos', 'loss'];

/** LB1–LB2 tüm makaleler + kategori filtresi. */
export default function Articles() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const [cat, setCat] = useState<string | null>(null);
  const list = useArticles(i18n.language === 'tr' ? 'tr' : 'en', (profile.data?.mode ?? 'cycle') as Mode, cat);
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title={t('articles.title')} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {[null, ...CATS].map((c) => (
            <Pressable key={c ?? 'all'} accessibilityRole="tab" accessibilityState={{ selected: cat === c }} onPress={() => setCat(c)} style={[styles.chip, cat === c && styles.chipOn]}>
              <Text style={[styles.chipText, cat === c && styles.chipTextOn]}>{c ? t(`articles.cat.${c}`) : t('community.all')}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={list.data ?? []}
        keyExtractor={(a) => a.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={list.isLoading ? <ActivityIndicator color={palette.violet600} /> : <Text style={styles.empty}>{t('content.empty')}</Text>}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="link" style={styles.row} onPress={() => router.push({ pathname: '/article/[id]', params: { id: item.id } })}>
            <Text style={styles.emoji}>{item.cover_emoji ?? '📖'}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{item.title}</Text>
              {item.summary ? <Text style={styles.sub} numberOfLines={2}>{item.summary}</Text> : null}
              <Text style={styles.meta}>
                {t(`articles.cat.${item.category}`, { defaultValue: item.category })}
                {item.read_minutes ? ` · ${t('content.minutes', { n: item.read_minutes })}` : ''}
                {item.approved_by ? ' · ⚕️' : ''}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.sand },
  chips: { paddingHorizontal: 15, paddingVertical: 10, gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line },
  chipOn: { backgroundColor: palette.ink800, borderColor: palette.ink800 },
  chipText: { fontFamily: fonts.semibold, fontSize: 11.5, color: palette.ink700 },
  chipTextOn: { color: palette.white },
  list: { padding: 15, gap: 10 },
  empty: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  row: { flexDirection: 'row', gap: 12, backgroundColor: palette.white, borderRadius: 16, padding: 14 },
  emoji: { fontSize: 28 },
  title: { fontFamily: fonts.extrabold, fontSize: 13.5, color: palette.ink800 },
  sub: { fontFamily: fonts.medium, fontSize: 11.5, color: palette.ink600, marginTop: 2 },
  meta: { fontFamily: fonts.semibold, fontSize: 10.5, color: palette.ink500, marginTop: 4 },
});
