import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useArticle } from '@/features/content/api';
import { Markdown } from '@/features/content/Markdown';
import { fonts, palette } from '@/theme/tokens';

/** Makale okuyucu (S6–S9). Yalnızca uzman onaylı, yayınlanmış içerik gelir (RLS). */
export default function ArticleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const a = useArticle(id);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('content.close')} hitSlop={12} onPress={() => router.back()}>
          <Feather name="x" size={20} color={palette.ink600} />
        </Pressable>
      </View>
      {a.isLoading ? (
        <ActivityIndicator style={styles.center} color={palette.violet600} />
      ) : !a.data ? (
        <Text style={styles.empty}>{t('content.notFound')}</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.body}>
          {a.data.cover_emoji ? <Text style={styles.cover}>{a.data.cover_emoji}</Text> : null}
          <Text style={styles.title} accessibilityRole="header">
            {a.data.title}
          </Text>
          <Text style={styles.meta}>
            {[a.data.read_minutes ? t('content.minutes', { n: a.data.read_minutes }) : null, a.data.approved_by ? t('content.approvedBy', { name: a.data.approved_by }) : null]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {a.data.summary ? <Text style={styles.summary}>{a.data.summary}</Text> : null}
          <Markdown source={a.data.body} />
          <View style={styles.disclaimer}>
            <Text style={styles.disclaimerText}>⚕️ {t('content.disclaimer')}</Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.white },
  header: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 16, paddingVertical: 10 },
  center: { marginTop: 40 },
  empty: { fontFamily: fonts.medium, fontSize: 13, color: palette.ink500, textAlign: 'center', marginTop: 40 },
  body: { padding: 20, gap: 12, paddingBottom: 40 },
  cover: { fontSize: 44 },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: palette.ink800 },
  meta: { fontFamily: fonts.semibold, fontSize: 11, color: palette.violet600 },
  summary: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: palette.ink600 },
  disclaimer: { backgroundColor: palette.violet50, borderRadius: 14, padding: 12, marginTop: 8 },
  disclaimerText: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 17, color: palette.ink700 },
});
