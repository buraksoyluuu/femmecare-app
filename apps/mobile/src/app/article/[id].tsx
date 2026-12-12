import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInterstitial } from '@/features/ads/useInterstitial';

import { Button } from '@/components/fc/Button';
import { markArticleRead, SENSITIVE_CATEGORIES, useArticle, useSavedArticles, useToggleSave } from '@/features/content/api';
import { useContentPrefs } from '@/features/content/prefs';
import { Markdown } from '@/features/content/Markdown';
import { SupportCard } from '@/features/content/SupportCard';
import { fonts, palette } from '@/theme/tokens';

/** Makale okuyucu (S6–S9). Yalnızca uzman onaylı, yayınlanmış içerik gelir (RLS). */
export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const a = useArticle(id);
  const saved = useSavedArticles();
  const toggle = useToggleSave();
  const prefs = useContentPrefs();
  const isSaved = !!id && !!saved.data?.has(id);
  const gated = !!a.data && SENSITIVE_CATEGORIES.includes(a.data.category) && !prefs.allowed.includes(a.data.id);
  const interstitial = useInterstitial();
  const [openedAt] = useState(() => Date.now());
  const close = () => {
    router.back();
    // Okunmuş (≥20 sn) ve hassas kategoride olmayan makaleden çıkarken.
    if (a.data && !SENSITIVE_CATEGORIES.includes(a.data.category) && Date.now() - openedAt > 20_000) interstitial('article_done');
  };

  useEffect(() => {
    if (a.data && !gated) void markArticleRead(a.data.id);
  }, [a.data, gated]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        {a.data && !gated ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isSaved }} aria-selected={isSaved}
            accessibilityLabel={t(isSaved ? 'articles.unsave' : 'articles.save')}
            hitSlop={12}
            onPress={() => toggle.mutate({ id: a.data!.id, saved: isSaved })}
          >
            <Feather name="bookmark" size={20} color={isSaved ? palette.rose500 : palette.ink600} />
          </Pressable>
        ) : <View />}
        <Pressable accessibilityRole="button" accessibilityLabel={t('content.close')} hitSlop={12} onPress={close}>
          <Feather name="x" size={20} color={palette.ink600} />
        </Pressable>
      </View>
      {a.isLoading ? (
        <ActivityIndicator style={styles.center} color={palette.violet600} />
      ) : !a.data ? (
        <Text style={styles.empty}>{t('content.notFound')}</Text>
      ) : gated ? (
        <View style={styles.gate}>
          <Text style={{ fontSize: 40 }}>🫶</Text>
          <Text style={styles.title}>{t('content.sensitive.title')}</Text>
          <Text style={styles.summary}>{t('content.sensitive.body')}</Text>
          <Button label={t('content.sensitive.show')} onPress={() => prefs.allow(a.data!.id)} />
          <Button
            kind="ghost"
            label={t('content.sensitive.hide')}
            onPress={() => {
              prefs.hide(a.data!.category);
              router.back();
            }}
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          {a.data.cover_emoji ? <Text style={styles.cover}>{a.data.cover_emoji}</Text> : null}
          <Text style={styles.title} accessibilityRole="header">
            {a.data.title}
          </Text>
          <Text style={styles.meta}>
            {[a.data.read_minutes ? t('content.minutes', { n: a.data.read_minutes }) : null, a.data.approved_by ? t(a.data.approved_at ? 'content.approvedByOn' : 'content.approvedBy', { name: a.data.approved_by, date: a.data.approved_at ? new Date(a.data.approved_at).toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { month: 'long', year: 'numeric' }) : '' }) : null]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {a.data.summary ? <Text style={styles.summary}>{a.data.summary}</Text> : null}
          <Markdown source={a.data.body} />
          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerText}>⚕️ {t('content.disclaimer')}</Text>
          </View>
          {/* Madde 17: sağlık içeriği sayfasında sponsorlu/PRO tanıtım bloğu yok; reklam makale listesinde. */}
          {(SENSITIVE_CATEGORIES.includes(a.data.category) || /kendine zarar|self-harm|intihar|suicid/i.test(a.data.body)) && <SupportCard />}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.white },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  gate: { flex: 1, padding: 28, gap: 14, alignItems: 'stretch', justifyContent: 'center' },
  center: { marginTop: 40 },
  empty: { fontFamily: fonts.medium, fontSize: 14.5, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  body: { padding: 20, gap: 12, paddingBottom: 40 },
  cover: { fontSize: 44 },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.ink800 },
  meta: { fontFamily: fonts.semibold, fontSize: 12.5, color: palette.violet600 },
  summary: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: palette.ink600 },
  disclaimer: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12, marginTop: 8 },
  disclaimerText: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19, color: palette.ink700 },
});
