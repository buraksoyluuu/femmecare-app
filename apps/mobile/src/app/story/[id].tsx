import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useMarkStoryViewed, useStories } from '@/features/content/api';
import { useProfile } from '@/features/cycle/api';
import type { Mode } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

const SLIDE_MS = 6000;

/** Story oynatıcı (S2–S5): dokun ileri/geri, üstte ilerleme çubukları, son slaytta "Devamını oku". */
export default function StoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const stories = useStories(i18n.language === 'tr' ? 'tr' : 'en', (profile.data?.mode ?? 'cycle') as Mode);
  const markViewed = useMarkStoryViewed();
  const story = stories.data?.find((s) => s.id === id);
  const [index, setIndex] = useState(0);
  const slides = story?.slides ?? [];
  const last = index >= slides.length - 1;

  useEffect(() => {
    if (story) markViewed.mutate(story.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  useEffect(() => {
    if (!slides.length) return;
    const timer = setTimeout(() => (last ? router.back() : setIndex((i) => i + 1)), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index, last, slides.length]);

  if (!story) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.text}>{stories.isLoading ? '…' : t('content.notFound')}</Text>
      </SafeAreaView>
    );
  }

  const slide = slides[index];
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: slide.bg ?? '#E2607A' }]}>
      <View style={styles.bars}>
        {slides.map((_, i) => (
          <View key={i} style={[styles.bar, i <= index && styles.barOn]} />
        ))}
      </View>
      <View style={styles.top}>
        <Text style={styles.storyTitle}>{story.title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('content.close')} hitSlop={12} onPress={() => router.back()}>
          <Feather name="x" size={22} color={palette.white} />
        </Pressable>
      </View>
      <View style={styles.stage}>
        <Pressable style={styles.half} accessibilityLabel="‹" onPress={() => setIndex((i) => Math.max(0, i - 1))} />
        <Pressable style={styles.half} accessibilityLabel="›" onPress={() => (last ? router.back() : setIndex((i) => i + 1))} />
        <View pointerEvents="none" style={styles.content}>
          {slide.emoji ? <Text style={styles.emoji}>{slide.emoji}</Text> : null}
          <Text style={styles.text}>{slide.text}</Text>
        </View>
      </View>
      {last && story.article_id && (
        <Pressable accessibilityRole="button" style={styles.more} onPress={() => router.replace({ pathname: '/article/[id]', params: { id: story.article_id! } })}>
          <Text style={styles.moreText}>{t('content.readMore')} ›</Text>
        </Pressable>
      )}
      {story.approved_by ? <Text style={styles.approved}>{t('content.approvedBy', { name: story.approved_by })}</Text> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', backgroundColor: palette.ink800 },
  bars: { flexDirection: 'row', gap: 4, paddingHorizontal: 12, paddingTop: 8 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  barOn: { backgroundColor: palette.white },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  storyTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.white },
  stage: { flex: 1, flexDirection: 'row' },
  half: { flex: 1 },
  content: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 },
  emoji: { fontSize: 64 },
  text: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 30, color: palette.white, textAlign: 'center' },
  more: { marginHorizontal: 20, marginBottom: 10, height: 48, borderRadius: 14, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: fonts.extrabold, fontSize: 13, color: palette.rose700 },
  approved: { fontFamily: fonts.medium, fontSize: 10.5, color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginBottom: 12 },
});
