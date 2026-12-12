import { Feather } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useInterstitial } from '@/features/ads/useInterstitial';
import { track } from '@/features/analytics';

import { Button } from '@/components/fc/Button';
import { useMarkStoryViewed, useStories, useStoryViews } from '@/features/content/api';
import { nextUnreadStory } from '@/features/content/stories';
import { useProfile } from '@/features/cycle/api';
import type { Mode } from '@/features/onboarding/model';
import { fonts, palette } from '@/theme/tokens';

const SLIDE_MS = 6000;

/** Açık zemin üzerinde koyu metin (pastel story arka planları için okunabilirlik). */
export function isLight(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
}

/** Story oynatıcı (S2–S5): dokun ileri/geri, üstte ilerleme çubukları, son slaytta "Devamını oku". */
export default function StoryScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const stories = useStories(i18n.language === 'tr' ? 'tr' : 'en', (profile.data?.mode ?? 'cycle') as Mode);
  const markViewed = useMarkStoryViewed();
  const views = useStoryViews();
  // B-18: /story/next → şeritteki ilk okunmamış hikâye
  const id = rawId === 'next' ? nextUnreadStory(stories.data ?? [], views.data ?? new Set())?.id : rawId;
  const story = stories.data?.find((s) => s.id === id);
  const [index, setIndex] = useState(0);
  const [ended, setEnded] = useState(false);
  const interstitial = useInterstitial();
  const slides = story?.slides ?? [];
  const last = index >= slides.length - 1;
  const list = stories.data ?? [];
  const pos = list.findIndex((s) => s.id === id);
  const next = pos >= 0 ? list[pos + 1] : undefined;
  // S2→S3: hikaye bitince sıradakine geç; hepsi bitince S9 "Bugünlük hepsi bu".
  const advance = () => {
    if (!last) return setIndex((i) => i + 1);
    if (next) {
      setIndex(0);
      router.setParams({ id: next.id });
    } else setEnded(true);
  };

  useEffect(() => {
    if (story) {
      markViewed.mutate(story.id);
      track('story_view');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  useEffect(() => {
    if (!slides.length) return;
    if (ended) return;
    const timer = setTimeout(advance, SLIDE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, last, slides.length, ended, id]);

  if (ended) {
    return (
      <SafeAreaView style={[styles.screen, styles.center, { padding: 28, gap: 14 }]}>
        <Text style={{ fontSize: 52 }}>🎉</Text>
        <Text style={styles.text}>{t('content.storiesEnd.title')}</Text>
        <Text style={styles.endBody}>{t('content.storiesEnd.body')}</Text>
        <Button label={t('content.storiesEnd.all')} onPress={() => router.replace('/articles')} style={{ alignSelf: 'stretch' }} />
        <Button
          kind="ghost"
          label={t('content.close')}
          onPress={() => {
            router.back();
            interstitial('story_done');
          }}
          style={{ alignSelf: 'stretch' }}
        />
      </SafeAreaView>
    );
  }

  if (!story) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Text style={styles.text}>{stories.isLoading ? '…' : t('content.notFound')}</Text>
      </SafeAreaView>
    );
  }

  const slide = slides[Math.min(index, slides.length - 1)];
  const light = isLight(slide.bg ?? '#E2607A');
  const fg = light ? palette.ink800 : palette.white;
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: slide.bg ?? '#E2607A' }]}>
      <View style={styles.bars}>
        {slides.map((_, i) => (
          <View key={i} style={[styles.bar, light && styles.barDark, i <= index && (light ? styles.barOnDark : styles.barOn)]} />
        ))}
      </View>
      <View style={styles.top}>
        <Text style={[styles.storyTitle, { color: fg }]}>{story.title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('content.close')} hitSlop={12} onPress={() => router.back()}>
          <Feather name="x" size={22} color={fg} />
        </Pressable>
      </View>
      <View style={styles.stage}>
        <Pressable style={styles.half} accessibilityLabel="‹" onPress={() => setIndex((i) => Math.max(0, i - 1))} />
        <Pressable style={styles.half} accessibilityLabel="›" onPress={advance} />
        <View pointerEvents="none" style={styles.content}>
          {slide.emoji ? <Text style={styles.emoji}>{slide.emoji}</Text> : null}
          <Text style={[styles.text, { color: fg }]}>{slide.text}</Text>
        </View>
      </View>
      {last && story.article_id && (
        <Pressable accessibilityRole="button" style={styles.more} onPress={() => router.replace({ pathname: '/article/[id]', params: { id: story.article_id! } })}>
          <Text style={styles.moreText}>{t('content.readMore')} ›</Text>
        </Pressable>
      )}
      {story.approved_by ? <Text style={[styles.approved, light && { color: palette.ink600 }]}>{t(story.approved_at ? 'content.approvedByOn' : 'content.approvedBy', { name: story.approved_by, date: story.approved_at ? new Date(story.approved_at).toLocaleDateString(i18n.language === 'tr' ? 'tr-TR' : 'en-GB', { month: 'long', year: 'numeric' }) : '' })}</Text> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', backgroundColor: palette.ink800 },
  bars: { flexDirection: 'row', gap: 4, paddingHorizontal: 12, paddingTop: 8 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)' },
  barOn: { backgroundColor: palette.white },
  barDark: { backgroundColor: 'rgba(27,31,50,0.18)' },
  barOnDark: { backgroundColor: palette.ink800 },
  endBody: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  storyTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: palette.white },
  stage: { flex: 1, flexDirection: 'row' },
  half: { flex: 1 },
  content: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 },
  emoji: { fontSize: 64 },
  text: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 30, color: palette.white, textAlign: 'center' },
  more: { marginHorizontal: 20, marginBottom: 10, height: 48, borderRadius: 14, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: fonts.extrabold, fontSize: 14.5, color: palette.rose700 },
  approved: { fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(255,255,255,0.85)', textAlign: 'center', marginBottom: 12 },
});
